import Image from 'next/image';
import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { count, eq } from 'drizzle-orm';
import { logout } from '@/app/actions/public';
import { AdminNav } from '@/components/admin/AdminNav';
import { getDb } from '@/db/client';
import { affiliateApplications, orders } from '@/db/schema';
import { getCurrentUser } from '@/lib/auth';
import { isStaff, modulesFor, ROLE_LABELS } from '@/lib/permissions';

export const metadata: Metadata = { title: { default: 'Admin', template: '%s · PUFO Admin' }, robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (!isStaff(user.role)) redirect('/account');
  const db = getDb();
  const [[openOrders], [pendingApps]] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, 'confirmed')),
    db.select({ n: count() }).from(affiliateApplications).where(eq(affiliateApplications.status, 'pending'))
  ]);
  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="admin-brand">
          <strong><Image src="/brand/pufo-logo-dark-bg.svg" alt="PUFO" width={1411} height={203} className="admin-logo" unoptimized /></strong>
          <small>Admin console</small>
        </div>
        <AdminNav modules={[...modulesFor(user.role)]} counts={{ orders: openOrders.n, affiliates: pendingApps.n }} />
        <div className="admin-user">
          <small>{ROLE_LABELS[user.role]}</small>
          <div style={{ margin: '4px 0 8px' }}>{user.name}</div>
          <Link href="/">View store</Link>
          <form action={logout} style={{ display: 'inline' }}><button type="submit">Log out</button></form>
        </div>
      </aside>
      <main className="admin-main" id="main">{children}</main>
    </div>
  );
}
