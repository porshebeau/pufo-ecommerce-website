import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { createDatabase, type Database } from '../src/db/client.ts';
import { affiliateCommissions, categories, inventoryMovements, orders, products, users } from '../src/db/schema.ts';
import { approveApplication, declineApplication, getAffiliateDashboard, markCommissionsPaid, submitApplication } from '../src/lib/affiliates.ts';
import { affiliateWelcomeEmail, sendEmail } from '../src/lib/email.ts';
import { changeStock } from '../src/lib/inventory.ts';
import { computeTotals, rupeesToPaise } from '../src/lib/money.ts';
import { createOrder, markOrderPaid, attachRazorpayOrder, updateOrderStatus, releaseAbandonedOrders, type CheckoutInput } from '../src/lib/orders.ts';
import { verifyPaymentSignature, verifyWebhookSignature } from '../src/lib/razorpay.ts';
import { can } from '../src/lib/permissions.ts';
import { createHmac } from 'node:crypto';

const customer: CheckoutInput['customer'] = { email: 'Asha@Example.com', name: 'Asha P', phone: '9876543210', addressLine1: '12 MG Road', city: 'Pune', state: 'Maharashtra', postcode: '411001' };

async function freshDb() {
  const dir = mkdtempSync(path.join(tmpdir(), 'pufo-test-'));
  const db = createDatabase(`file:${path.join(dir, 'test.db')}`);
  await migrate(db, { migrationsFolder: 'drizzle' });
  await db.insert(users).values({ email: 'staff@pufo.test', name: 'Staff', role: 'root', passwordHash: 'x' }); // id 1, used as reviewer
  const [category] = await db.insert(categories).values({ slug: 'robots', name: 'Robots' }).returning();
  const [soak] = await db.insert(products).values({ sku: 'T-1', slug: 'soak', name: 'Soak', categoryId: category.id, price: rupeesToPaise(899), stock: 5 }).returning();
  const [card] = await db.insert(products).values({ sku: 'T-2', slug: 'card', name: 'Card', categoryId: category.id, price: rupeesToPaise(249), stock: 1 }).returning();
  const [draft] = await db.insert(products).values({ sku: 'T-3', slug: 'draft', name: 'Draft', categoryId: category.id, price: 100, stock: 9, status: 'draft' }).returning();
  return { db, soak, card, draft, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

async function stockOf(db: Database, id: number) {
  const [row] = await db.select({ stock: products.stock }).from(products).where(eq(products.id, id));
  return row.stock;
}

test('totals: free shipping from ₹999, ₹79 below, ₹50 COD fee, discount in basis points', () => {
  assert.deepEqual(computeTotals({ subtotal: rupeesToPaise(899), paymentMethod: 'razorpay' }), { subtotal: 89900, discount: 0, shipping: 7900, codFee: 0, total: 97800 });
  assert.equal(computeTotals({ subtotal: rupeesToPaise(1000), paymentMethod: 'razorpay' }).shipping, 0);
  assert.equal(computeTotals({ subtotal: rupeesToPaise(1000), paymentMethod: 'cod' }).total, rupeesToPaise(1050));
  const discounted = computeTotals({ subtotal: rupeesToPaise(1000), discountBps: 1000, paymentMethod: 'razorpay' });
  assert.equal(discounted.discount, rupeesToPaise(100));
  assert.equal(discounted.shipping, rupeesToPaise(79), 'shipping is judged after the discount');
});

test('checkout uses database prices, reserves stock, and logs movements', async () => {
  const { db, soak, cleanup } = await freshDb();
  try {
    const order = await createOrder(db, { items: [{ productId: soak.id, qty: 2 }], customer, paymentMethod: 'cod' });
    assert.match(order.number, /^PUFO-\d+$/);
    assert.equal(order.subtotal, rupeesToPaise(1798));
    assert.equal(order.total, rupeesToPaise(1798 + 50));
    assert.equal(order.status, 'confirmed');
    assert.equal(order.email, 'asha@example.com');
    assert.equal(await stockOf(db, soak.id), 3);
    const moves = await db.select().from(inventoryMovements).where(eq(inventoryMovements.productId, soak.id));
    assert.deepEqual(moves.map((m) => [m.delta, m.stockAfter, m.reason]), [[-2, 3, 'sale']]);
  } finally { cleanup(); }
});

test('checkout refuses overselling, draft products and empty carts — and rolls back fully', async () => {
  const { db, soak, card, draft, cleanup } = await freshDb();
  try {
    await assert.rejects(createOrder(db, { items: [{ productId: soak.id, qty: 1 }, { productId: card.id, qty: 2 }], customer, paymentMethod: 'cod' }), /Only 1 of Card left/);
    assert.equal(await stockOf(db, soak.id), 5, 'earlier line in the failed order is rolled back');
    assert.equal((await db.select().from(orders)).length, 0);
    await assert.rejects(createOrder(db, { items: [{ productId: draft.id, qty: 1 }], customer, paymentMethod: 'cod' }), /no longer available/);
    await assert.rejects(createOrder(db, { items: [], customer, paymentMethod: 'cod' }), /cart is waiting/);
  } finally { cleanup(); }
});

test('affiliate flow: apply → approve → code discount → paid → delivered → payout; cancel voids', async () => {
  const { db, soak, cleanup } = await freshDb();
  try {
    const { reference } = await submitApplication(db, { name: 'Mira Kapoor', email: 'MIRA@example.com', platform: 'instagram', handle: '@mira' });
    assert.equal(reference, 'AF-0001');
    await assert.rejects(submitApplication(db, { name: 'Mira', email: 'mira@example.com', platform: 'blog', handle: 'x' }), /already applied/);
    const affiliate = await approveApplication(db, 1, 1);
    assert.equal(affiliate.code, 'MIRA10');
    await assert.rejects(approveApplication(db, 1, 1), /already approved/);

    const order = await createOrder(db, { items: [{ productId: soak.id, qty: 2 }], customer, paymentMethod: 'razorpay', code: 'mira10' });
    assert.equal(order.status, 'pending');
    assert.equal(order.discount, rupeesToPaise(179.8));
    await attachRazorpayOrder(db, order.id, 'order_test_1');
    await markOrderPaid(db, { razorpayOrderId: 'order_test_1', razorpayPaymentId: 'pay_1' });
    await markOrderPaid(db, { razorpayOrderId: 'order_test_1', razorpayPaymentId: 'pay_1' }); // webhook repeat is harmless
    let [commission] = await db.select().from(affiliateCommissions);
    assert.equal(commission.amount, Math.floor(((order.subtotal - order.discount) * 1500) / 10_000));
    assert.equal(commission.status, 'pending');
    assert.equal((await markCommissionsPaid(db, affiliate.id)).length, 0, 'not payable before delivery');

    for (const status of ['packed', 'shipped', 'delivered'] as const) await updateOrderStatus(db, { orderId: order.id, status, userId: 1 });
    assert.equal((await markCommissionsPaid(db, affiliate.id)).length, 1);
    [commission] = await db.select().from(affiliateCommissions);
    assert.equal(commission.status, 'paid');

    const referred = await createOrder(db, { items: [{ productId: soak.id, qty: 1 }], customer, paymentMethod: 'cod', referralCode: 'MIRA10' });
    assert.equal(referred.affiliateId, affiliate.id, 'referral cookie attributes the order');
    assert.equal(referred.discount, 0, 'a referral link alone gives no discount');
    await updateOrderStatus(db, { orderId: referred.id, status: 'cancelled', userId: 1 });
    assert.equal(await stockOf(db, soak.id), 3, 'cancelled order is restocked');
    await assert.rejects(createOrder(db, { items: [{ productId: soak.id, qty: 1 }], customer, paymentMethod: 'cod', code: 'NOPE99' }), /isn't active/);

    await submitApplication(db, { name: 'Dev', email: 'dev@example.com', platform: 'blog', handle: 'dev.blog' });
    await declineApplication(db, 2, 1);
    await assert.rejects(declineApplication(db, 2, 1), /Only pending/);
  } finally { cleanup(); }
});

test('status changes follow the allowed flow; COD becomes paid on delivery', async () => {
  const { db, soak, cleanup } = await freshDb();
  try {
    const order = await createOrder(db, { items: [{ productId: soak.id, qty: 1 }], customer, paymentMethod: 'cod' });
    await assert.rejects(updateOrderStatus(db, { orderId: order.id, status: 'delivered', userId: 1 }), /can't be moved/);
    await updateOrderStatus(db, { orderId: order.id, status: 'packed', userId: 1 });
    await updateOrderStatus(db, { orderId: order.id, status: 'shipped', userId: 1, trackingNumber: 'BD123' });
    const delivered = await updateOrderStatus(db, { orderId: order.id, status: 'delivered', userId: 1 });
    assert.equal(delivered.paymentStatus, 'paid');
    assert.equal(delivered.trackingNumber, 'BD123');
    await assert.rejects(updateOrderStatus(db, { orderId: order.id, status: 'cancelled', userId: 1 }), /can't be moved/);
  } finally { cleanup(); }
});

test('abandoned online checkouts release their stock', async () => {
  const { db, soak, cleanup } = await freshDb();
  try {
    const order = await createOrder(db, { items: [{ productId: soak.id, qty: 2 }], customer, paymentMethod: 'razorpay' });
    assert.equal(await releaseAbandonedOrders(db, 45), 0, 'fresh orders are kept');
    await db.update(orders).set({ createdAt: new Date(Date.now() - 60 * 60_000).toISOString() }).where(eq(orders.id, order.id));
    assert.equal(await releaseAbandonedOrders(db, 45), 1);
    assert.equal(await stockOf(db, soak.id), 5);
  } finally { cleanup(); }
});

test('manual stock adjustments cannot go negative', async () => {
  const { db, card, cleanup } = await freshDb();
  try {
    assert.equal(await changeStock(db, { productId: card.id, delta: 10, reason: 'restock' }), 11);
    await assert.rejects(changeStock(db, { productId: card.id, delta: -12, reason: 'damaged' }), /Only 11 of Card left/);
  } finally { cleanup(); }
});

test('Razorpay signatures are verified with HMAC-SHA256', () => {
  const secret = 'test_secret';
  const signature = createHmac('sha256', secret).update('order_1|pay_1').digest('hex');
  assert.equal(verifyPaymentSignature({ orderId: 'order_1', paymentId: 'pay_1', signature }, secret), true);
  assert.equal(verifyPaymentSignature({ orderId: 'order_1', paymentId: 'pay_2', signature }, secret), false);
  assert.equal(verifyPaymentSignature({ orderId: 'order_1', paymentId: 'pay_1', signature: 'zz' }, secret), false);
  const body = '{"event":"payment.captured"}';
  assert.equal(verifyWebhookSignature(body, createHmac('sha256', 'wh').update(body).digest('hex'), 'wh'), true);
  assert.equal(verifyWebhookSignature(body, 'deadbeef', 'wh'), false);
});

test('role permissions', () => {
  assert.equal(can('root', 'team'), true);
  assert.equal(can('inventory', 'orders'), false);
  assert.equal(can('marketing', 'affiliates'), true);
  assert.equal(can('customer', 'dashboard'), false);
});

test('affiliate dashboard: matched by email, totals by commission status, no void orders', async () => {
  const { db, soak, cleanup } = await freshDb();
  try {
    assert.equal(await getAffiliateDashboard(db, 'nobody@example.com'), null);
    await submitApplication(db, { name: 'Mira Kapoor', email: 'mira@example.com', platform: 'instagram', handle: '@mira' });
    const affiliate = await approveApplication(db, 1, 1);
    const delivered = await createOrder(db, { items: [{ productId: soak.id, qty: 1 }], customer, paymentMethod: 'cod', code: 'MIRA10' });
    for (const status of ['packed', 'shipped', 'delivered'] as const) await updateOrderStatus(db, { orderId: delivered.id, status, userId: 1 });
    const cancelled = await createOrder(db, { items: [{ productId: soak.id, qty: 1 }], customer, paymentMethod: 'cod', code: 'MIRA10' });
    for (const status of ['packed', 'shipped', 'delivered'] as const) await updateOrderStatus(db, { orderId: cancelled.id, status, userId: 1 });
    await db.update(affiliateCommissions).set({ status: 'void' }).where(eq(affiliateCommissions.orderId, cancelled.id));

    const dashboard = await getAffiliateDashboard(db, '  MIRA@Example.com ');
    assert.ok(dashboard);
    assert.equal(dashboard.affiliate.id, affiliate.id);
    assert.equal(dashboard.orderCount, 1, 'void commission is not counted');
    assert.deepEqual(dashboard.totals, { pending: 0, payable: Math.floor(((delivered.subtotal - delivered.discount) * 1500) / 10_000), paid: 0 });
    assert.deepEqual(dashboard.recent.map((c) => c.orderNumber), [delivered.number]);
    assert.equal(Object.keys(dashboard.recent[0]).some((key) => /email|name|phone|address/i.test(key)), false, 'no customer details');
  } finally { cleanup(); }
});

test('affiliate welcome email carries the code, link and terms, escaped; no API key means not sent', async () => {
  const email = affiliateWelcomeEmail({ name: 'Mira <b>Kapoor</b>', email: 'mira@example.com', code: 'MIRA10', discountBps: 1000, commissionBps: 1500 });
  assert.equal(email.to, 'mira@example.com');
  assert.match(email.subject, /MIRA10/);
  for (const part of ['MIRA10', '/?ref=MIRA10', '10% off', '15% commission', '/account']) assert.ok(email.text.includes(part), part);
  assert.ok(!email.html.includes('<b>'), 'name is escaped');
  const saved = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  const log = console.info;
  console.info = () => {};
  try {
    assert.deepEqual(await sendEmail(email), { sent: false, reason: 'RESEND_API_KEY is not set' });
  } finally {
    console.info = log;
    if (saved !== undefined) process.env.RESEND_API_KEY = saved;
  }
});
