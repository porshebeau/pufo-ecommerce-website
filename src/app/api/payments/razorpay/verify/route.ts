import { after } from 'next/server';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { sendOrderEmails } from '@/lib/order-emails';
import { markOrderPaid, OrderError } from '@/lib/orders';
import { verifyPaymentSignature } from '@/lib/razorpay';

const schema = z.object({ razorpay_order_id: z.string().min(1).max(64), razorpay_payment_id: z.string().min(1).max(64), razorpay_signature: z.string().min(1).max(256) });

export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'Invalid payment response' }, { status: 400 });
  const { razorpay_order_id: orderId, razorpay_payment_id: paymentId, razorpay_signature: signature } = parsed.data;
  if (!verifyPaymentSignature({ orderId, paymentId, signature })) return Response.json({ error: 'Payment could not be verified.' }, { status: 400 });
  try {
    const db = getDb();
    const order = await markOrderPaid(db, { razorpayOrderId: orderId, razorpayPaymentId: paymentId });
    // The webhook may confirm the same payment; order_emails makes sure only one confirmation goes out.
    after(() => sendOrderEmails(db, order.id, ['confirmation', 'shop_alert']));
    return Response.json({ ok: true, orderNumber: order.number });
  } catch (error) {
    if (error instanceof OrderError) return Response.json({ error: error.message }, { status: 409 });
    throw error;
  }
}
