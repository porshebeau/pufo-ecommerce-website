import Link from 'next/link';
import { and, count, desc, eq, gte, inArray, lte, sql, sum } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { affiliateApplications, affiliateCommissions, orderItems, orders, products } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';
import { releaseAbandonedOrders } from '@/lib/orders';
import { can } from '@/lib/permissions';
import { razorpayConfigured } from '@/lib/razorpay';
import { shopAlertAddress } from '@/lib/order-emails';

export const metadata = { title: 'Dashboard' };

const REVENUE_STATUSES = ['confirmed', 'packed', 'shipped', 'delivered'] as const;
// Orders are stored in UTC; the shop runs on India time (UTC+5:30, no daylight saving), so days are counted in IST.
const IST_OFFSET_MS = 330 * 60_000;

export default async function Dashboard({ searchParams }: PageProps<'/admin'>) {
  const user = await requireStaff('dashboard');
  const { denied } = await searchParams;
  const db = getDb();
  await releaseAbandonedOrders(db).catch(() => 0);
  const since = new Date(Date.now() - 30 * 86_400_000).toISOString();
  const counted = and(inArray(orders.status, [...REVENUE_STATUSES]), gte(orders.createdAt, since));

  const [[revenue], [toShip], lowStock, recent, [pendingApps], [commissionOwed], daily, top] = await Promise.all([
    db.select({ total: sum(orders.total), n: count() }).from(orders).where(counted),
    db.select({ n: count() }).from(orders).where(inArray(orders.status, ['confirmed', 'packed'])),
    db.select().from(products).where(and(eq(products.status, 'active'), lte(products.stock, products.lowStockThreshold))).orderBy(products.stock).limit(6),
    db.select().from(orders).orderBy(desc(orders.id)).limit(6),
    db.select({ n: count() }).from(affiliateApplications).where(eq(affiliateApplications.status, 'pending')),
    db.select({ total: sum(affiliateCommissions.amount) }).from(affiliateCommissions).where(eq(affiliateCommissions.status, 'approved')),
    db.select({ day: sql<string>`substr(datetime(${orders.createdAt}, '+330 minutes'), 1, 10)`, total: sum(orders.total) }).from(orders).where(counted).groupBy(sql`1`),
    db.select({ name: orderItems.name, units: sum(orderItems.qty) }).from(orderItems).innerJoin(orders, eq(orders.id, orderItems.orderId)).where(counted).groupBy(orderItems.name).orderBy(desc(sum(orderItems.qty))).limit(5)
  ]);

  const revenueTotal = Number(revenue.total ?? 0);
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() + IST_OFFSET_MS - (13 - i) * 86_400_000).toISOString().slice(0, 10));
  const byDay = new Map(daily.map((d) => [d.day, Number(d.total ?? 0)]));
  const peak = Math.max(1, ...days.map((d) => byDay.get(d) ?? 0));

  return (
    <>
      <header className="admin-head">
        <div>
          <p className="sec-eyebrow">Last 30 days</p>
          <h1>Hello, {user.name.split(' ')[0]}.</h1>
        </div>
      </header>
      {denied && <p className="notice error">Your role doesn’t include that section.</p>}
      {user.role === 'root' && <SetupChecklist />}
      <div className="stat-grid" style={{ marginBottom: 'var(--sp-3)' }}>
        <div className="stat"><span>Revenue</span><strong>{formatINR(revenueTotal)}</strong><small>{revenue.n} orders</small></div>
        <div className="stat"><span>Average order</span><strong>{formatINR(revenue.n ? revenueTotal / revenue.n : 0)}</strong><small>per order</small></div>
        <div className="stat"><span>To ship</span><strong>{toShip.n}</strong><small>confirmed or packed</small></div>
        <div className="stat"><span>Low stock</span><strong>{lowStock.length}</strong><small>at or below threshold</small></div>
        <div className="stat"><span>Applications</span><strong>{pendingApps.n}</strong><small>affiliates waiting</small></div>
        <div className="stat"><span>Commission owed</span><strong>{formatINR(Number(commissionOwed.total ?? 0))}</strong><small>delivered orders</small></div>
      </div>
      <div className="admin-2col">
        <div className="admin-grid">
          <section className="panel">
            <h2>Revenue · last 14 days</h2>
            <div className="bar-chart" role="img" aria-label={`Daily revenue over the last 14 days, peak ${formatINR(peak)}`}>
              {days.map((day) => (
                <div key={day} title={`${day}: ${formatINR(byDay.get(day) ?? 0)}`}>
                  <i style={{ height: `${((byDay.get(day) ?? 0) / peak) * 100}%` }} />
                  <span>{day.slice(8)}</span>
                </div>
              ))}
            </div>
          </section>
          <section className="panel">
            <h2>Recent orders {can(user.role, 'orders') && <Link href="/admin/orders">All orders</Link>}</h2>
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th>Order</th><th>Customer</th><th>Status</th><th className="num">Total</th></tr></thead>
                <tbody>
                  {recent.length ? recent.map((o) => (
                    <tr key={o.id}>
                      <td>{can(user.role, 'orders') ? <Link href={`/admin/orders/${o.id}`}>{o.number}</Link> : o.number}<small>{o.paymentMethod.toUpperCase()}</small></td>
                      <td>{o.name}<small>{o.city}</small></td>
                      <td><span className={`pill pill-${o.status}`}>{o.status}</span></td>
                      <td className="num">{formatINR(o.total)}</td>
                    </tr>
                  )) : <tr><td colSpan={4}>No orders yet.</td></tr>}
                </tbody>
              </table>
            </div>
          </section>
        </div>
        <div className="admin-grid">
          <section className="panel">
            <h2>Low stock {can(user.role, 'inventory') && <Link href="/admin/inventory">Inventory</Link>}</h2>
            {lowStock.length ? (
              <ul style={{ display: 'grid', gap: 8 }}>
                {lowStock.map((p) => <li key={p.id} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{p.name}</span><span className="pill pill-low">{p.stock} left</span></li>)}
              </ul>
            ) : <p className="field-hint">Everything is well stocked.</p>}
          </section>
          <section className="panel">
            <h2>Best sellers</h2>
            {top.length ? (
              <ol style={{ display: 'grid', gap: 8, listStyle: 'decimal', paddingLeft: 18 }}>
                {top.map((t) => <li key={t.name}>{t.name} <small className="field-hint">· {t.units} sold</small></li>)}
              </ol>
            ) : <p className="field-hint">Sales will appear here.</p>}
          </section>
        </div>
      </div>
    </>
  );
}

/** Integrations that are switched off until their keys are in the environment (.env locally, host settings in production). */
function SetupChecklist() {
  const missing = [
    !razorpayConfigured() && 'Online payments are off: add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET. Checkout offers cash on delivery only until then.',
    razorpayConfigured() && !process.env.RAZORPAY_WEBHOOK_SECRET && 'Add RAZORPAY_WEBHOOK_SECRET and a webhook in Razorpay, so orders are still marked paid if a customer closes the tab after paying.',
    !process.env.RESEND_API_KEY && 'Email is off: add RESEND_API_KEY (and EMAIL_FROM on your verified domain). Order emails are held, and you can send them from each order once it’s on.',
    !shopAlertAddress() && 'Add ORDER_ALERT_EMAIL to get an email for every new order.'
  ].filter(Boolean) as string[];
  if (!missing.length) return null;
  return (
    <div className="notice">
      <strong>Finish setup</strong>
      <ul style={{ margin: '6px 0 0', paddingLeft: 18 }}>{missing.map((m) => <li key={m}>{m}</li>)}</ul>
    </div>
  );
}
