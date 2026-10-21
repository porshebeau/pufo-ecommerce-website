import { after } from 'next/server';
import { getDb } from '@/db/client';
import { sendOrderEmails } from '@/lib/order-emails';
import { markOrderPaid, markPaymentFailed, OrderError } from '@/lib/orders';
import { verifyWebhookSignature } from '@/lib/razorpay';

/**
 * Backup confirmation from Razorpay (payment.captured / payment.failed), so an
 * order is still marked paid if the customer closes the tab before the callback.
 */
export async function POST(request: Request) {
  const raw = await request.text();
  if (!verifyWebhookSignature(raw, request.headers.get('x-razorpay-signature') ?? '')) {
    return Response.json({ error: 'Invalid signature' }, { status: 401 });
  }
  const event = JSON.parse(raw) as { event?: string; payload?: { payment?: { entity?: { id?: string; order_id?: string } } } };
  const payment = event.payload?.payment?.entity;
  if (!payment?.order_id || !payment.id) return Response.json({ ok: true });
  const db = getDb();
  try {
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const order = await markOrderPaid(db, { razorpayOrderId: payment.order_id, razorpayPaymentId: payment.id });
      after(() => sendOrderEmails(db, order.id, ['confirmation', 'shop_alert']));
    }
    if (event.event === 'payment.failed') await markPaymentFailed(db, payment.order_id);
  } catch (error) {
    if (!(error instanceof OrderError)) throw error;
    console.warn('Razorpay webhook:', error.message);
  }
  return Response.json({ ok: true });
}
