import Link from 'next/link';
import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { resendOrderEmail, setOrderStatus } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/ActionForm';
import { getDb } from '@/db/client';
import { affiliates, orderEmails, orderItems, orders, type OrderEmailKind } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';
import { shopAlertAddress } from '@/lib/order-emails';
import { STATUS_FLOW } from '@/lib/orders';

export const metadata = { title: 'Order' };

export default async function OrderAdmin({ params }: PageProps<'/admin/orders/[id]'>) {
  await requireStaff('orders');
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, Number((await params).id)));
  if (!order) notFound();
  const [items, emails, [affiliate]] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
    db.select().from(orderEmails).where(eq(orderEmails.orderId, order.id)),
    order.affiliateId ? db.select().from(affiliates).where(eq(affiliates.id, order.affiliateId)) : Promise.resolve([undefined])
  ]);
  const next = STATUS_FLOW[order.status];
  const sentByKind = new Map(emails.map((e) => [e.kind, e]));
  // Show each email once it applies to this order, or once one has been attempted.
  const applies: Record<OrderEmailKind, boolean> = {
    confirmation: order.status !== 'pending',
    shop_alert: order.status !== 'pending',
    shipped: order.status === 'shipped' || order.status === 'delivered',
    cancelled: order.status === 'cancelled' && (order.paymentMethod === 'cod' || order.paymentStatus === 'refunded')
  };
  const emailRows = (Object.keys(EMAIL_LABELS) as OrderEmailKind[]).filter((kind) => applies[kind] || sentByKind.has(kind));
  const alertTo = shopAlertAddress();
  return (
    <>
      <header className="admin-head">
        <div><p className="sec-eyebrow"><Link href="/admin/orders">Orders</Link> / {new Date(order.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}</p><h1>{order.number}</h1></div>
        <div><span className={`pill pill-${order.status}`}>{order.status}</span> <span className={`pill pill-${order.paymentStatus}`}>{order.paymentMethod === 'cod' ? 'COD' : 'Razorpay'} · {order.paymentStatus}</span></div>
      </header>
      <div className="admin-2col">
        <section className="panel">
          <h2>Items</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Item</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Total</th></tr></thead>
              <tbody>
                {items.map((i) => <tr key={i.id}><td>{i.name}<small>{i.sku}</small></td><td className="num">{i.qty}</td><td className="num">{formatINR(i.unitPrice)}</td><td className="num">{formatINR(i.unitPrice * i.qty)}</td></tr>)}
                <tr><td colSpan={3}>Subtotal</td><td className="num">{formatINR(order.subtotal)}</td></tr>
                {order.discount > 0 && <tr><td colSpan={3}>Discount ({order.promoCode})</td><td className="num">−{formatINR(order.discount)}</td></tr>}
                <tr><td colSpan={3}>Shipping</td><td className="num">{formatINR(order.shipping)}</td></tr>
                {order.codFee > 0 && <tr><td colSpan={3}>COD handling</td><td className="num">{formatINR(order.codFee)}</td></tr>}
                <tr><td colSpan={3}><strong>Total</strong></td><td className="num"><strong>{formatINR(order.total)}</strong></td></tr>
              </tbody>
            </table>
          </div>
          {order.giftNote && <p className="notice" style={{ marginTop: 'var(--sp-2)' }}><strong>Gift note:</strong> {order.giftNote}</p>}
        </section>
        <div className="admin-grid">
          <section className="panel">
            <h2>Update status</h2>
            {next.length ? (
              <ActionForm action={setOrderStatus} className="admin-grid">
                <input type="hidden" name="orderId" value={order.id} />
                <select name="status" defaultValue={next[0]} aria-label="New status" className="form-field" style={{ padding: 10, borderRadius: 8 }}>
                  {next.map((s) => <option key={s} value={s}>{s === 'cancelled' ? 'Cancel & restock' : `Mark ${s}`}</option>)}
                </select>
                <input name="trackingNumber" placeholder="Tracking number (optional)" defaultValue={order.trackingNumber ?? ''} style={{ padding: 10, borderRadius: 8, border: '1.5px solid var(--c-rule)' }} aria-label="Tracking number" />
                <button className="btn-primary" type="submit">Update order</button>
              </ActionForm>
            ) : <p className="field-hint">This order is {order.status} — no further changes.</p>}
            {order.paymentMethod === 'razorpay' && order.status === 'pending' && <p className="field-hint" style={{ marginTop: 8 }}>Waiting for payment. Unpaid online orders release their stock automatically after 45 minutes.</p>}
          </section>
          {emailRows.length > 0 && (
            <section className="panel">
              <h2>Emails</h2>
              <ul className="admin-grid" style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                {emailRows.map((kind) => {
                  const sent = sentByKind.get(kind);
                  const blocked = kind === 'shop_alert' && !alertTo;
                  return (
                    <li key={kind}>
                      <strong>{EMAIL_LABELS[kind]}</strong>{' '}
                      <span className={`pill pill-${sent?.status ?? 'none'}`}>{sent ? EMAIL_STATUS_LABELS[sent.status] : 'not sent yet'}</span>
                      {sent && <small className="field-hint" style={{ display: 'block' }}>to {sent.to} · {new Date(sent.updatedAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}{sent.error && sent.status === 'failed' ? ` · ${sent.error}` : ''}</small>}
                      {blocked ? (
                        <small className="field-hint" style={{ display: 'block' }}>Set ORDER_ALERT_EMAIL to get these.</small>
                      ) : (
                        <ActionForm action={resendOrderEmail}>
                          <input type="hidden" name="orderId" value={order.id} />
                          <input type="hidden" name="kind" value={kind} />
                          <button className="link-button" type="submit">{sent?.status === 'sent' ? 'Send again' : 'Send now'}</button>
                        </ActionForm>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
          <section className="panel">
            <h2>Customer</h2>
            <p>{order.name}<br /><a href={`mailto:${order.email}`}>{order.email}</a><br /><a href={`tel:${order.phone}`}>{order.phone}</a></p>
            <p style={{ marginTop: 8 }}>{order.addressLine1}{order.addressLine2 ? <><br />{order.addressLine2}</> : null}<br />{order.city}, {order.state} {order.postcode}</p>
            {order.razorpayPaymentId && <p className="field-hint" style={{ marginTop: 8 }}>Payment ID: {order.razorpayPaymentId}</p>}
            {affiliate && <p className="field-hint" style={{ marginTop: 8 }}>Affiliate: {affiliate.name} ({affiliate.code})</p>}
          </section>
        </div>
      </div>
    </>
  );
}

const EMAIL_LABELS: Record<OrderEmailKind, string> = {
  confirmation: 'Order confirmation',
  shipped: 'Shipped',
  cancelled: 'Cancellation',
  shop_alert: 'New-order alert to you'
};

const EMAIL_STATUS_LABELS = { sending: 'sending', sent: 'sent', not_sent: 'held: no email key', failed: 'failed' } as const;
