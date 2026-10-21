import { createHmac, timingSafeEqual } from 'node:crypto';
import Razorpay from 'razorpay';

export function razorpayConfigured() {
  return Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);
}

export function razorpayKeyId() {
  return process.env.RAZORPAY_KEY_ID ?? '';
}

function client() {
  if (!razorpayConfigured()) throw new Error('Razorpay keys are not configured.');
  return new Razorpay({ key_id: process.env.RAZORPAY_KEY_ID!, key_secret: process.env.RAZORPAY_KEY_SECRET! });
}

export async function createRazorpayOrder(input: { amount: number; receipt: string; notes?: Record<string, string> }) {
  const order = await client().orders.create({ amount: input.amount, currency: 'INR', receipt: input.receipt, notes: input.notes });
  return { id: order.id, amount: Number(order.amount), currency: order.currency };
}

function safeEqualHex(expected: string, received: string) {
  const a = Buffer.from(expected, 'hex');
  const b = Buffer.from(received, 'hex');
  return a.length === b.length && a.length > 0 && timingSafeEqual(a, b);
}

/** Checkout handler signature: HMAC_SHA256(order_id + "|" + payment_id, key_secret). */
export function verifyPaymentSignature(input: { orderId: string; paymentId: string; signature: string }, secret = process.env.RAZORPAY_KEY_SECRET ?? '') {
  if (!secret) return false;
  const expected = createHmac('sha256', secret).update(`${input.orderId}|${input.paymentId}`).digest('hex');
  return safeEqualHex(expected, input.signature);
}

/** Webhook signature: HMAC_SHA256(raw request body, webhook secret). */
export function verifyWebhookSignature(rawBody: string, signature: string, secret = process.env.RAZORPAY_WEBHOOK_SECRET ?? '') {
  if (!secret || !signature) return false;
  const expected = createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeEqualHex(expected, signature);
}
