import Link from 'next/link';
import { desc, eq, like, or } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { ORDER_STATUS, orders, type OrderStatus } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';

export const metadata = { title: 'Orders' };

export default async function OrdersAdmin({ searchParams }: PageProps<'/admin/orders'>) {
  await requireStaff('orders');
  const { status, q } = await searchParams;
  const filter = typeof status === 'string' && (ORDER_STATUS as readonly string[]).includes(status) ? (status as OrderStatus) : null;
  const search = typeof q === 'string' ? q.trim().slice(0, 60) : '';
  const where = filter ? eq(orders.status, filter) : search ? or(like(orders.number, `%${search}%`), like(orders.email, `%${search.toLowerCase()}%`), like(orders.name, `%${search}%`)) : undefined;
  const rows = await getDb().select().from(orders).where(where).orderBy(desc(orders.id)).limit(200);
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">Fulfilment</p><h1>Orders</h1></div></header>
      <form className="inline-form" style={{ marginBottom: 'var(--sp-2)' }} role="search">
        <input name="q" type="search" placeholder="Order, name or email" defaultValue={search} aria-label="Search orders" />
        <button className="btn-sm" type="submit">Search</button>
      </form>
      <nav className="chips" aria-label="Filter by status">
        <Link className="chip" href="/admin/orders" aria-current={!filter ? 'page' : undefined}>All</Link>
        {ORDER_STATUS.map((s) => <Link key={s} className="chip" href={`/admin/orders?status=${s}`} aria-current={filter === s ? 'page' : undefined}>{s}</Link>)}
      </nav>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Order</th><th>Customer</th><th>Payment</th><th>Status</th><th>Affiliate</th><th className="num">Total</th></tr></thead>
          <tbody>
            {rows.length ? rows.map((o) => (
              <tr key={o.id}>
                <td><Link href={`/admin/orders/${o.id}`}>{o.number}</Link><small>{new Date(o.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}</small></td>
                <td>{o.name}<small>{o.email} · {o.city}</small></td>
                <td><span className={`pill pill-${o.paymentStatus}`}>{o.paymentMethod === 'cod' ? 'COD' : 'Online'} · {o.paymentStatus}</span></td>
                <td><span className={`pill pill-${o.status}`}>{o.status}</span></td>
                <td>{o.promoCode ?? (o.affiliateId ? 'Referral' : '—')}</td>
                <td className="num">{formatINR(o.total)}</td>
              </tr>
            )) : <tr><td colSpan={6}>No orders match.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
