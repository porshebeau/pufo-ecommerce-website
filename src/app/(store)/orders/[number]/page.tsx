import type { Metadata } from 'next';
import Link from 'next/link';
import { MascotSays, Starry } from '@/components/Characters';
import { notFound } from 'next/navigation';
import { getCurrentUser } from '@/lib/auth';
import { TrackEvent } from '@/components/analytics/TrackEvent';
import { getOrderForViewer } from '@/lib/customer-orders';
import { formatINR } from '@/lib/money';

export const metadata: Metadata = { title: 'Your order', robots: { index: false, follow: false } };

const statusCopy: Record<string, string> = {
  pending: 'Waiting for payment to complete.',
  confirmed: 'Confirmed — we’re preparing it by hand.',
  packed: 'Packed and ready to leave.',
  shipped: 'On its way to you.',
  delivered: 'Delivered. We hope it landed softly.',
  cancelled: 'This order was cancelled.'
};

export default async function OrderPage({ params, searchParams }: PageProps<'/orders/[number]'>) {
  const [{ number }, { t }, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  const order = await getOrderForViewer(number, typeof t === 'string' ? t : undefined, user?.id);
  if (!order) notFound();
  const firstName = order.name.split(' ')[0];
  return (
    <div className="page-wrap" style={{ maxWidth: 760 }}>
      {order.status !== 'cancelled' && (
        <TrackEvent
          event="purchase"
          onceKey={`ga-purchase-${order.number}`}
          items={order.items.map((item) => ({ item_id: item.sku, item_name: item.name, price: item.unitPrice / 100, quantity: item.qty }))}
          extra={{ transaction_id: order.number, value: order.total / 100, shipping: order.shipping / 100, coupon: order.promoCode ?? undefined, payment_type: order.paymentMethod }}
        />
      )}
      <header className="page-head" style={{ textAlign: 'center' }}>
        {order.status !== 'cancelled' && <MascotSays mascot={<Starry />} bubble="var(--pink)">yay!</MascotSays>}
        <p className="sec-eyebrow">Order {order.number}</p>
        <h1>{order.status === 'cancelled' ? 'Order cancelled.' : `Thank you, ${firstName}.`}</h1>
        {order.status !== 'cancelled' && <p className="pdp-lede">It’s on its way soon. Joy, given shape.</p>}
        <div className="creative-xo" aria-hidden="true">Xo</div>
      </header>
      <section className="card-panel" aria-label="Order details">
        <p style={{ marginBottom: 'var(--sp-2)' }}>
          <span className={`pill pill-${order.status}`}>{order.status}</span>{' '}
          <span className={`pill pill-${order.paymentStatus}`}>{order.paymentMethod === 'cod' ? `COD · ${order.paymentStatus}` : `Payment ${order.paymentStatus}`}</span>
        </p>
        <p className="field-hint" style={{ marginBottom: 'var(--sp-3)' }}>{statusCopy[order.status]}{order.trackingNumber ? ` Tracking: ${order.trackingNumber}` : ''}</p>
        {order.items.map((item) => (
          <div className="summary-line" key={item.id}><span>{item.name} × {item.qty}</span><span>{formatINR(item.unitPrice * item.qty)}</span></div>
        ))}
        <div className="summary-line"><span>Subtotal</span><span>{formatINR(order.subtotal)}</span></div>
        {order.discount > 0 && <div className="summary-line"><span>Discount ({order.promoCode})</span><span>−{formatINR(order.discount)}</span></div>}
        <div className="summary-line"><span>Shipping</span><span>{order.shipping ? formatINR(order.shipping) : 'Free'}</span></div>
        {order.codFee > 0 && <div className="summary-line"><span>COD handling</span><span>{formatINR(order.codFee)}</span></div>}
        <div className="summary-line total"><span>Total</span><span>{formatINR(order.total)}</span></div>
        <p style={{ marginTop: 'var(--sp-3)', fontSize: 'var(--step--1)', color: 'rgba(var(--ink-rgb),0.72)' }}>
          Delivering to {order.name}, {order.addressLine1}{order.addressLine2 ? `, ${order.addressLine2}` : ''}, {order.city}, {order.state} {order.postcode}.
        </p>
      </section>
      <p style={{ textAlign: 'center', marginTop: 'var(--sp-4)' }}>
        <Link className="btn-secondary" href="/shop">Keep browsing</Link>
      </p>
      <p className="field-hint" style={{ textAlign: 'center', marginTop: 'var(--sp-2)' }}>Bookmark this page to check your order any time.</p>
    </div>
  );
}
