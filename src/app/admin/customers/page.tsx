import { count, desc, eq, max, sum } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { newsletterSubscribers, orders } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';

export const metadata = { title: 'Customers' };

export default async function CustomersAdmin() {
  await requireStaff('customers');
  const db = getDb();
  const [rows, [subs]] = await Promise.all([
    db.select({ email: orders.email, name: max(orders.name), city: max(orders.city), orders: count(), spent: sum(orders.total), last: max(orders.createdAt) })
      .from(orders).where(eq(orders.paymentStatus, 'paid')).groupBy(orders.email).orderBy(desc(sum(orders.total))).limit(200),
    db.select({ n: count() }).from(newsletterSubscribers)
  ]);
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">{subs.n} newsletter subscribers</p><h1>Customers</h1></div></header>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Customer</th><th className="num">Paid orders</th><th className="num">Lifetime spend</th><th>Last order</th></tr></thead>
          <tbody>
            {rows.length ? rows.map((c) => (
              <tr key={c.email}>
                <td>{c.name}<small>{c.email} · {c.city}</small></td>
                <td className="num">{c.orders}{c.orders > 1 && <small>Returning</small>}</td>
                <td className="num">{formatINR(Number(c.spent ?? 0))}</td>
                <td>{c.last ? new Date(c.last).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' }) : '—'}</td>
              </tr>
            )) : <tr><td colSpan={4}>Customers appear here after their first paid order.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
