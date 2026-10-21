import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { eq } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/libsql/migrator';
import { createDatabase } from '../src/db/client.ts';
import { categories, orderEmails, orderItems, orders, products } from '../src/db/schema.ts';
import { rupeesToPaise } from '../src/lib/money.ts';
import { orderCancelledEmail, orderConfirmationEmail, orderShippedEmail, sendOrderEmail, shopAlertEmail } from '../src/lib/order-emails.ts';
import { attachRazorpayOrder, createOrder, markOrderPaid, updateOrderStatus, type CheckoutInput } from '../src/lib/orders.ts';

const customer: CheckoutInput['customer'] = { email: 'asha@example.com', name: 'Asha <i>P</i>', phone: '9876543210', addressLine1: '12 MG Road', city: 'Pune', state: 'Maharashtra', postcode: '411001' };

async function setup() {
  const dir = mkdtempSync(path.join(tmpdir(), 'pufo-email-test-'));
  const db = createDatabase(`file:${path.join(dir, 'test.db')}`);
  await migrate(db, { migrationsFolder: 'drizzle' });
  const [category] = await db.insert(categories).values({ slug: 'robots', name: 'Robots' }).returning();
  const [soak] = await db.insert(products).values({ sku: 'T-1', slug: 'soak', name: 'Rooted', categoryId: category.id, price: rupeesToPaise(899), stock: 10 }).returning();
  const order = (paymentMethod: 'cod' | 'razorpay', giftNote?: string) =>
    createOrder(db, { items: [{ productId: soak.id, qty: 2 }], customer, paymentMethod, giftNote });
  return { db, order, cleanup: () => rmSync(dir, { recursive: true, force: true }) };
}

/** Runs `fn` with a fake Resend: records each email instead of sending it. */
async function withFakeResend<T>(fn: (sent: { to: string[]; subject: string }[]) => Promise<T>, opts: { fail?: boolean } = {}) {
  const saved = { key: process.env.RESEND_API_KEY, fetch: globalThis.fetch };
  const sent: { to: string[]; subject: string }[] = [];
  process.env.RESEND_API_KEY = 're_test';
  globalThis.fetch = (async (_url: string, init: RequestInit) => {
    if (opts.fail) return new Response(JSON.stringify({ message: 'domain not verified' }), { status: 403 });
    sent.push(JSON.parse(String(init.body)));
    return new Response('{}', { status: 200 });
  }) as typeof fetch;
  try {
    return await fn(sent);
  } finally {
    globalThis.fetch = saved.fetch;
    if (saved.key === undefined) delete process.env.RESEND_API_KEY; else process.env.RESEND_API_KEY = saved.key;
  }
}

const quiet = async <T>(fn: () => Promise<T>) => {
  const log = console.info;
  console.info = () => {};
  try { return await fn(); } finally { console.info = log; }
};

test('order emails: confirmation lists items, totals, COD amount, address and gift note, all escaped', async () => {
  const { db, order, cleanup } = await setup();
  try {
    const placed = await order('cod', 'For <b>Mira</b>');
    const [row] = await db.select().from(orders).where(eq(orders.id, placed.id));
    const items = await db.select().from(orderItems).where(eq(orderItems.orderId, placed.id));
    const email = orderConfirmationEmail(row, items);
    assert.equal(email.to, 'asha@example.com');
    assert.equal(email.subject, `Order ${row.number} is confirmed`);
    for (const part of ['2 × Rooted', '₹1,798', 'COD handling: ₹50', 'Total: ₹1,848', 'Pay ₹1,848 in cash', '12 MG Road', 'Pune, Maharashtra 411001', `/orders/${row.number}?t=${row.accessToken}`, 'For <b>Mira</b>']) {
      assert.ok(email.text.includes(part), part);
    }
    assert.ok(!email.html.includes('<b>Mira') && !email.html.includes('<i>P'), 'customer input is escaped in HTML');

    const shipped = orderShippedEmail({ ...row, trackingNumber: 'DLV123' }, items);
    assert.match(shipped.text, /Tracking number: DLV123/);
    assert.match(shipped.text, /keep ₹1,848 ready in cash/);

    assert.match(orderCancelledEmail(row).text, /Nothing was charged/);
    assert.match(orderCancelledEmail({ ...row, paymentStatus: 'refunded' }).text, /₹1,848 will be refunded/);

    const alert = shopAlertEmail(row, items, 'owner@example.com');
    assert.equal(alert.to, 'owner@example.com');
    assert.match(alert.text, new RegExp(`/admin/orders/${row.id}`));
  } finally {
    cleanup();
  }
});

test('order emails: held without a key, sent once, never twice, and can be sent again on purpose', async () => {
  const { db, order, cleanup } = await setup();
  const savedKey = process.env.RESEND_API_KEY;
  delete process.env.RESEND_API_KEY;
  try {
    const placed = await order('cod');
    // No key yet: recorded as held, nothing leaves the server.
    assert.equal(await quiet(() => sendOrderEmail(db, placed.id, 'confirmation')), 'not_sent');
    const [held] = await db.select().from(orderEmails).where(eq(orderEmails.orderId, placed.id));
    assert.equal(held.status, 'not_sent');

    await withFakeResend(async (sent) => {
      // A second automatic attempt is a no-op, even once the key exists.
      assert.equal(await sendOrderEmail(db, placed.id, 'confirmation'), 'skipped');
      assert.equal(sent.length, 0);
      // Admin "Send now" forces it.
      assert.equal(await sendOrderEmail(db, placed.id, 'confirmation', { force: true }), 'sent');
      assert.deepEqual(sent.map((e) => e.to), [['asha@example.com']]);
      const [row] = await db.select().from(orderEmails).where(eq(orderEmails.orderId, placed.id));
      assert.equal(row.status, 'sent');
      assert.equal(row.error, null);
    });

    await withFakeResend(async () => {
      assert.equal(await sendOrderEmail(db, placed.id, 'shipped'), 'failed');
      const rows = await db.select().from(orderEmails).where(eq(orderEmails.orderId, placed.id));
      assert.equal(rows.find((r) => r.kind === 'shipped')?.error, 'domain not verified');
    }, { fail: true });
  } finally {
    if (savedKey !== undefined) process.env.RESEND_API_KEY = savedKey;
    cleanup();
  }
});

test('order emails: checkout callback and webhook racing on one payment send one confirmation', async () => {
  const { db, order, cleanup } = await setup();
  try {
    const placed = await order('razorpay');
    await attachRazorpayOrder(db, placed.id, 'order_RACE');
    await markOrderPaid(db, { razorpayOrderId: 'order_RACE', razorpayPaymentId: 'pay_1' });
    await withFakeResend(async (sent) => {
      const outcomes = await Promise.all([sendOrderEmail(db, placed.id, 'confirmation'), sendOrderEmail(db, placed.id, 'confirmation')]);
      assert.deepEqual(outcomes.sort(), ['sent', 'skipped']);
      assert.equal(sent.length, 1);
    });
  } finally {
    cleanup();
  }
});

test('order emails: no cancellation email for an unpaid online checkout; no shop alert without ORDER_ALERT_EMAIL', async () => {
  const { db, order, cleanup } = await setup();
  const savedAlert = process.env.ORDER_ALERT_EMAIL;
  delete process.env.ORDER_ALERT_EMAIL;
  try {
    const abandoned = await order('razorpay');
    await updateOrderStatus(db, { orderId: abandoned.id, status: 'cancelled', userId: 0 });
    await withFakeResend(async (sent) => {
      assert.equal(await sendOrderEmail(db, abandoned.id, 'cancelled'), 'skipped');
      assert.equal(await sendOrderEmail(db, abandoned.id, 'shop_alert'), 'skipped');
      process.env.ORDER_ALERT_EMAIL = 'owner@example.com';
      const cod = await order('cod');
      assert.equal(await sendOrderEmail(db, cod.id, 'shop_alert'), 'sent');
      await updateOrderStatus(db, { orderId: cod.id, status: 'cancelled', userId: 1 });
      assert.equal(await sendOrderEmail(db, cod.id, 'cancelled'), 'sent');
      assert.deepEqual(sent.map((e) => e.to[0]), ['owner@example.com', 'asha@example.com']);
    });
  } finally {
    if (savedAlert === undefined) delete process.env.ORDER_ALERT_EMAIL; else process.env.ORDER_ALERT_EMAIL = savedAlert;
    cleanup();
  }
});
