import { cookies } from 'next/headers';
import { after } from 'next/server';
import { getDb } from '@/db/client';
import { getCurrentUser } from '@/lib/auth';
import { attachRazorpayOrder, createOrder, OrderError, releaseAbandonedOrders, updateOrderStatus } from '@/lib/orders';
import { sendOrderEmails } from '@/lib/order-emails';
import { createRazorpayOrder, razorpayConfigured, razorpayKeyId } from '@/lib/razorpay';
import { checkoutSchema, fieldErrors } from '@/lib/validation';
import { REF_COOKIE } from '@/lib/referral';

export async function POST(request: Request) {
  const parsed = checkoutSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: 'A few details need a second look.', errors: fieldErrors(parsed.error) }, { status: 400 });
  const input = parsed.data;
  if (input.paymentMethod === 'razorpay' && !razorpayConfigured()) {
    return Response.json({ error: 'Online payment isn’t available right now. Choose cash on delivery.' }, { status: 400 });
  }

  const db = getDb();
  await releaseAbandonedOrders(db).catch(() => 0);
  const user = await getCurrentUser();
  const referralCode = (await cookies()).get(REF_COOKIE)?.value ?? null;

  let order;
  try {
    order = await createOrder(db, { ...input, userId: user?.id ?? null, referralCode });
  } catch (error) {
    if (error instanceof OrderError) return Response.json({ error: error.message }, { status: 409 });
    throw error;
  }

  const confirmationUrl = `/orders/${order.number}?t=${order.accessToken}`;
  if (input.paymentMethod === 'cod') {
    // Online orders are confirmed (and emailed) once Razorpay says they're paid.
    after(() => sendOrderEmails(db, order.id, ['confirmation', 'shop_alert']));
    return Response.json({ orderNumber: order.number, confirmationUrl });
  }

  try {
    const rzp = await createRazorpayOrder({ amount: order.total, receipt: order.number, notes: { orderNumber: order.number } });
    await attachRazorpayOrder(db, order.id, rzp.id);
    return Response.json({
      orderNumber: order.number,
      confirmationUrl,
      razorpay: { key: razorpayKeyId(), orderId: rzp.id, amount: rzp.amount, currency: rzp.currency, name: 'PUFO', description: order.number, prefill: { name: order.name, email: order.email, contact: order.phone } }
    });
  } catch (error) {
    // Payment couldn't start: release the reserved stock straight away.
    await updateOrderStatus(db, { orderId: order.id, status: 'cancelled', userId: 0 }).catch(() => undefined);
    console.error('Razorpay order creation failed', error);
    return Response.json({ error: 'We couldn’t start the payment. Please try again, or choose cash on delivery.' }, { status: 502 });
  }
}
