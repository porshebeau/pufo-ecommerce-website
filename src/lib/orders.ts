import { randomBytes } from 'node:crypto';
import { and, eq, inArray } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { affiliateCommissions, orderItems, orders, products, type OrderStatus } from '../db/schema.ts';
import { findActiveAffiliateByCode, recordCommission, voidCommission } from './affiliates.ts';
import { changeStock, StockError } from './inventory.ts';
import { computeTotals } from './money.ts';

export class OrderError extends Error {}

export type CheckoutInput = {
  items: { productId: number; qty: number }[];
  customer: { email: string; name: string; phone: string; addressLine1: string; addressLine2?: string; city: string; state: string; postcode: string };
  paymentMethod: 'razorpay' | 'cod';
  code?: string | null;
  referralCode?: string | null;
  giftNote?: string | null;
  userId?: number | null;
};

/** Which status a staff member may move an order to from its current status. */
export const STATUS_FLOW: Record<OrderStatus, OrderStatus[]> = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['packed', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: []
};

export const MAX_QTY_PER_LINE = 20;

/**
 * Creates an order from product ids + quantities. Prices always come from the
 * database, stock is reserved atomically, and the affiliate is resolved from a
 * typed code (which also gives a discount) or the referral cookie.
 */
export async function createOrder(db: Database, input: CheckoutInput) {
  const lines = new Map<number, number>();
  for (const item of input.items) {
    if (!Number.isInteger(item.productId) || !Number.isInteger(item.qty) || item.qty < 1) throw new OrderError('Your cart has an item we could not read.');
    lines.set(item.productId, Math.min((lines.get(item.productId) ?? 0) + item.qty, MAX_QTY_PER_LINE));
  }
  if (!lines.size) throw new OrderError('Your cart is waiting. Add something beautiful.');

  return db.transaction(async (tx) => {
    const rows = await tx.select().from(products).where(inArray(products.id, [...lines.keys()]));
    const byId = new Map(rows.map((row) => [row.id, row]));
    const priced = [...lines].map(([productId, qty]) => {
      const product = byId.get(productId);
      if (!product || product.status !== 'active') throw new OrderError('Something in your cart is no longer available.');
      return { product, qty };
    });

    const typed = input.code ? await findActiveAffiliateByCode(tx, input.code) : null;
    if (input.code && !typed) throw new OrderError("That code isn't active. Check the spelling, or leave it blank.");
    const affiliate = typed ?? (input.referralCode ? await findActiveAffiliateByCode(tx, input.referralCode) : null);

    const subtotal = priced.reduce((sum, line) => sum + line.product.price * line.qty, 0);
    const totals = computeTotals({ subtotal, discountBps: typed ? typed.discountBps : 0, paymentMethod: input.paymentMethod });
    const accessToken = randomBytes(24).toString('base64url');

    const [order] = await tx
      .insert(orders)
      .values({
        number: `TMP-${accessToken}`,
        accessToken,
        userId: input.userId ?? null,
        email: input.customer.email.trim().toLowerCase(),
        name: input.customer.name.trim(),
        phone: input.customer.phone.trim(),
        addressLine1: input.customer.addressLine1.trim(),
        addressLine2: input.customer.addressLine2?.trim() || null,
        city: input.customer.city.trim(),
        state: input.customer.state.trim(),
        postcode: input.customer.postcode.trim(),
        ...totals,
        paymentMethod: input.paymentMethod,
        // Cash on delivery is confirmed straight away; online payment waits for Razorpay.
        status: input.paymentMethod === 'cod' ? 'confirmed' : 'pending',
        affiliateId: affiliate?.id ?? null,
        promoCode: typed?.code ?? null,
        giftNote: input.giftNote?.trim().slice(0, 300) || null
      })
      .returning();

    const number = `PUFO-${1000 + order.id}`;
    await tx.update(orders).set({ number }).where(eq(orders.id, order.id));

    for (const { product, qty } of priced) {
      try {
        await changeStock(tx, { productId: product.id, delta: -qty, reason: 'sale', orderId: order.id, note: number });
      } catch (error) {
        if (error instanceof StockError) throw new OrderError(error.message);
        throw error;
      }
      await tx.insert(orderItems).values({ orderId: order.id, productId: product.id, sku: product.sku, name: product.name, unitPrice: product.price, qty });
    }

    return { ...order, number };
  });
}

export async function attachRazorpayOrder(db: Database, orderId: number, razorpayOrderId: string) {
  await db.update(orders).set({ razorpayOrderId }).where(eq(orders.id, orderId));
}

/** Marks an online order paid. Idempotent, so the checkout callback and webhook can both call it. */
export async function markOrderPaid(db: Database, input: { razorpayOrderId: string; razorpayPaymentId: string }) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.razorpayOrderId, input.razorpayOrderId));
    if (!order) throw new OrderError('Order not found for this payment.');
    if (order.paymentStatus === 'paid') return order;
    if (order.status === 'cancelled') throw new OrderError('This order was cancelled before payment completed.');
    const [updated] = await tx
      .update(orders)
      .set({ paymentStatus: 'paid', status: order.status === 'pending' ? 'confirmed' : order.status, razorpayPaymentId: input.razorpayPaymentId, updatedAt: new Date().toISOString() })
      .where(eq(orders.id, order.id))
      .returning();
    await recordCommission(tx, { orderId: order.id, affiliateId: order.affiliateId, subtotal: order.subtotal, discount: order.discount });
    return updated;
  });
}

export async function markPaymentFailed(db: Database, razorpayOrderId: string) {
  await db
    .update(orders)
    .set({ paymentStatus: 'failed', updatedAt: new Date().toISOString() })
    .where(and(eq(orders.razorpayOrderId, razorpayOrderId), eq(orders.paymentStatus, 'pending')));
}

export async function updateOrderStatus(db: Database, input: { orderId: number; status: OrderStatus; userId: number; trackingNumber?: string | null }) {
  return db.transaction(async (tx) => {
    const [order] = await tx.select().from(orders).where(eq(orders.id, input.orderId));
    if (!order) throw new OrderError('Order not found.');
    if (!STATUS_FLOW[order.status].includes(input.status)) throw new OrderError(`An order that is ${order.status} can't be moved to ${input.status}.`);

    const patch: Partial<typeof orders.$inferInsert> = { status: input.status, updatedAt: new Date().toISOString() };
    if (input.trackingNumber !== undefined) patch.trackingNumber = input.trackingNumber || null;

    if (input.status === 'cancelled') {
      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      for (const item of items) {
        await changeStock(tx, { productId: item.productId, delta: item.qty, reason: 'cancel', orderId: order.id, userId: input.userId, note: order.number });
      }
      await voidCommission(tx, order.id);
      if (order.paymentStatus === 'paid') patch.paymentStatus = 'refunded';
    }

    if (input.status === 'delivered') {
      if (order.paymentMethod === 'cod' && order.paymentStatus !== 'paid') {
        patch.paymentStatus = 'paid';
        await recordCommission(tx, { orderId: order.id, affiliateId: order.affiliateId, subtotal: order.subtotal, discount: order.discount });
      }
      // Commission becomes payable once the order has actually reached the customer.
      await tx.update(affiliateCommissions).set({ status: 'approved' }).where(and(eq(affiliateCommissions.orderId, order.id), eq(affiliateCommissions.status, 'pending')));
    }

    const [updated] = await tx.update(orders).set(patch).where(eq(orders.id, order.id)).returning();
    return updated;
  });
}

/**
 * Online orders reserve stock at checkout. If payment never completes, release
 * that stock after `minutes` so abandoned checkouts don't hide inventory.
 */
export async function releaseAbandonedOrders(db: Database, minutes = 45) {
  const cutoff = new Date(Date.now() - minutes * 60_000).toISOString();
  const stale = await db
    .select({ id: orders.id, createdAt: orders.createdAt })
    .from(orders)
    .where(and(eq(orders.paymentMethod, 'razorpay'), eq(orders.status, 'pending'), inArray(orders.paymentStatus, ['pending', 'failed'])));
  let released = 0;
  for (const order of stale.filter((row) => row.createdAt < cutoff)) {
    await updateOrderStatus(db, { orderId: order.id, status: 'cancelled', userId: 0 });
    released += 1;
  }
  return released;
}
