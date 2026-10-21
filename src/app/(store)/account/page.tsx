import type { Metadata } from 'next';
import Link from 'next/link';
import { MascotSays, Starry } from '@/components/Characters';
import { logout } from '@/app/actions/public';
import { getDb } from '@/db/client';
import { getAffiliateDashboard } from '@/lib/affiliates';
import { requireUser } from '@/lib/auth';
import { listOrdersForUser } from '@/lib/customer-orders';
import { formatINR } from '@/lib/money';
import { isStaff } from '@/lib/permissions';
import { absoluteUrl } from '@/lib/site';

export const metadata: Metadata = { title: 'Your account', robots: { index: false, follow: false } };

export default async function AccountPage() {
  const user = await requireUser('/account');
  const [orders, partner] = await Promise.all([listOrdersForUser(user.id), getAffiliateDashboard(getDb(), user.email)]);
  return (
    <div className="page-wrap">
      <header className="page-head">
        <p className="sec-eyebrow">Your account</p>
        <h1>Hello, {user.name.split(' ')[0]}.</h1>
        <p className="sec-sub" style={{ marginBottom: 0 }}>{user.email}</p>
      </header>
      <div className="inline-form" style={{ marginBottom: 'var(--sp-4)' }}>
        {isStaff(user.role) && <Link href="/admin" className="btn-sm">Open admin</Link>}
        <form action={logout}><button type="submit" className="btn-sm ghost">Log out</button></form>
      </div>
      {partner && <AffiliateDashboard {...partner} />}
      <h2 className="sec-h" style={{ fontSize: 'var(--step-2)' }}>Your orders</h2>
      {orders.length ? (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Placed</th><th>Status</th><th className="num">Total</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><Link href={`/orders/${order.number}`}>{order.number}</Link></td>
                  <td>{new Date(order.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td><span className={`pill pill-${order.status}`}>{order.status}</span></td>
                  <td className="num">{formatINR(order.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state"><MascotSays mascot={<Starry color="var(--pink)" />}>first one&apos;s special</MascotSays><p className="pdp-lede">No orders yet — your first robot is waiting.</p><Link href="/shop" className="btn-primary">Shop the collection</Link></div>
      )}
    </div>
  );
}

type Dashboard = NonNullable<Awaited<ReturnType<typeof getAffiliateDashboard>>>;
const COMMISSION_LABEL: Record<string, string> = { pending: 'pending', approved: 'payable', paid: 'paid' };

function AffiliateDashboard({ affiliate, totals, orderCount, recent }: Dashboard) {
  const link = absoluteUrl(`/?ref=${affiliate.code}`);
  return (
    <section aria-labelledby="affiliate-title" style={{ marginBottom: 'var(--sp-6)' }}>
      <h2 id="affiliate-title" className="sec-h" style={{ fontSize: 'var(--step-2)' }}>Earn with PUFO</h2>
      {affiliate.status === 'paused' && <p className="notice" role="status">Your code is paused, so new orders aren’t being credited. Write to us if you think that’s a mistake.</p>}
      <div className="panel" style={{ marginBottom: 'var(--sp-2)' }}>
        <div className="stat-grid">
          <div><p className="field-label">Your code</p><strong style={{ fontFamily: 'var(--ff-body)', fontWeight: 700, fontSize: 'var(--step-2)', letterSpacing: '0.04em' }}>{affiliate.code}</strong></div>
          <div><p className="field-label">Your link</p><p style={{ overflowWrap: 'anywhere' }}>{link}</p></div>
        </div>
        <p className="field-hint" style={{ marginTop: 'var(--sp-2)' }}>
          Customers who type {affiliate.code} at checkout get {affiliate.discountBps / 100}% off. Anyone who clicks your link is remembered for 30 days.
          You earn {affiliate.commissionBps / 100}% on every order credited to you.
        </p>
      </div>
      <div className="stat-grid" style={{ marginBottom: 'var(--sp-2)' }}>
        <div className="stat"><span>Orders</span><strong>{orderCount}</strong><small>credited to you</small></div>
        <div className="stat"><span>Pending</span><strong>{formatINR(totals.pending)}</strong><small>paid, not yet delivered</small></div>
        <div className="stat"><span>Payable</span><strong>{formatINR(totals.payable)}</strong><small>delivered, due to you</small></div>
        <div className="stat"><span>Paid out</span><strong>{formatINR(totals.paid)}</strong><small>so far</small></div>
      </div>
      {recent.length > 0 && (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Placed</th><th>Commission</th><th className="num">Amount</th></tr></thead>
            <tbody>
              {recent.map((c) => (
                <tr key={c.orderNumber}>
                  <td>{c.orderNumber}</td>
                  <td>{new Date(c.placedAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' })}</td>
                  <td><span className={`pill pill-${c.status}`}>{COMMISSION_LABEL[c.status] ?? c.status}</span></td>
                  <td className="num">{formatINR(c.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
