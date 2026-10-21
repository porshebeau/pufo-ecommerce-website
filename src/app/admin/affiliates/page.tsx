import { count, desc, eq, sql, sum } from 'drizzle-orm';
import { payAffiliate, resendAffiliateWelcome, reviewApplication } from '@/app/actions/admin';
import { getDb } from '@/db/client';
import { affiliateApplications, affiliateCommissions, affiliates, orders } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';
import { absoluteUrl } from '@/lib/site';

export const metadata = { title: 'Affiliates' };

const PLATFORM: Record<string, string> = { instagram: 'Instagram', youtube: 'YouTube', blog: 'Blog / newsletter', community: 'Community', other: 'Other' };

export default async function AffiliatesAdmin({ searchParams }: PageProps<'/admin/affiliates'>) {
  await requireStaff('affiliates');
  const { notice } = await searchParams;
  const db = getDb();
  const [applications, partners] = await Promise.all([
    db.select().from(affiliateApplications).orderBy(sql`${affiliateApplications.status} = 'pending' desc`, desc(affiliateApplications.id)).limit(100),
    db.select({
      a: affiliates,
      orders: count(orders.id),
      sales: sql<number>`coalesce(sum(case when ${orders.status} != 'cancelled' then ${orders.subtotal} - ${orders.discount} end), 0)`,
      pending: sql<number>`coalesce((select sum(amount) from ${affiliateCommissions} c where c.affiliate_id = ${affiliates.id} and c.status = 'pending'), 0)`,
      owed: sql<number>`coalesce((select sum(amount) from ${affiliateCommissions} c where c.affiliate_id = ${affiliates.id} and c.status = 'approved'), 0)`,
      paid: sql<number>`coalesce((select sum(amount) from ${affiliateCommissions} c where c.affiliate_id = ${affiliates.id} and c.status = 'paid'), 0)`
    }).from(affiliates).leftJoin(orders, eq(orders.affiliateId, affiliates.id)).groupBy(affiliates.id).orderBy(desc(sum(orders.subtotal)))
  ]);
  const pendingCount = applications.filter((a) => a.status === 'pending').length;
  const safeLink = (handle: string) => (/^https?:\/\/\S+$/i.test(handle) ? handle : null);

  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">Creators &amp; partners</p><h1>Affiliates</h1></div></header>
      {typeof notice === 'string' && <p className="notice" role="status">{notice}</p>}
      <section className="panel" style={{ marginBottom: 'var(--sp-3)' }}>
        <h2>Applications <span className="field-hint">{pendingCount} pending</span></h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Applicant</th><th>Where</th><th>Why PUFO</th><th>Applied</th><th>Status</th><th /></tr></thead>
            <tbody>
              {applications.length ? applications.map((app) => (
                <tr key={app.id}>
                  <td>{app.name}<small><a href={`mailto:${app.email}`}>{app.email}</a></small></td>
                  <td>{PLATFORM[app.platform] ?? app.platform}<small>{safeLink(app.handle) ? <a href={app.handle} target="_blank" rel="noopener noreferrer nofollow">{app.handle}</a> : app.handle}{app.audience ? ` · ${app.audience}` : ''}</small></td>
                  <td style={{ maxWidth: '32ch' }}>{app.message || <span className="field-hint">—</span>}</td>
                  <td>{new Date(app.createdAt).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium' })}</td>
                  <td><span className={`pill pill-${app.status}`}>{app.status}</span></td>
                  <td>
                    {app.status === 'pending' && (
                      <form action={reviewApplication} className="inline-form">
                        <input type="hidden" name="applicationId" value={app.id} />
                        <button className="btn-sm" name="decision" value="approve">Approve</button>
                        <button className="btn-sm ghost" name="decision" value="decline">Decline</button>
                      </form>
                    )}
                  </td>
                </tr>
              )) : <tr><td colSpan={6}>No applications yet. They arrive from the Earn with PUFO page.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>
      <section className="panel">
        <h2>Partners</h2>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Affiliate</th><th>Code &amp; link</th><th className="num">Orders</th><th className="num">Net sales</th><th className="num">Pending</th><th className="num">Payable</th><th className="num">Paid</th><th /></tr></thead>
            <tbody>
              {partners.length ? partners.map(({ a, orders: n, sales, pending, owed, paid }) => (
                <tr key={a.id}>
                  <td>{a.name}<small>{a.email} · {a.commissionBps / 100}% commission</small></td>
                  <td><strong>{a.code}</strong><small>{absoluteUrl(`/?ref=${a.code}`)}</small></td>
                  <td className="num">{n}</td>
                  <td className="num">{formatINR(Number(sales))}</td>
                  <td className="num">{formatINR(Number(pending))}</td>
                  <td className="num">{formatINR(Number(owed))}</td>
                  <td className="num">{formatINR(Number(paid))}</td>
                  <td>
                    <div className="inline-form">
                      {Number(owed) > 0 && <form action={payAffiliate}><input type="hidden" name="affiliateId" value={a.id} /><button className="btn-sm">Mark paid</button></form>}
                      <form action={resendAffiliateWelcome}><input type="hidden" name="affiliateId" value={a.id} /><button className="btn-sm ghost">Email code</button></form>
                    </div>
                  </td>
                </tr>
              )) : <tr><td colSpan={8}>Approve an application to create your first partner.</td></tr>}
            </tbody>
          </table>
        </div>
        <p className="field-hint" style={{ marginTop: 8 }}>Commission is <em>pending</em> once an order is paid, becomes <em>payable</em> when it’s delivered, and is voided if the order is cancelled.</p>
      </section>
    </>
  );
}
