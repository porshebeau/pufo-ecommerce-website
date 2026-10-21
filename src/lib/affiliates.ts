import { and, desc, eq, sql } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { affiliateApplications, affiliateCommissions, affiliates, orders } from '../db/schema.ts';
import type { Executor } from './inventory.ts';

export const AFFILIATE_PLATFORMS = ['instagram', 'youtube', 'blog', 'community', 'other'] as const;

export class AffiliateError extends Error {}

export function normaliseCode(code: string | null | undefined) {
  const value = String(code ?? '').trim().toUpperCase();
  return /^[A-Z0-9]{3,20}$/.test(value) ? value : null;
}

export async function findActiveAffiliateByCode(db: Executor, code: string | null | undefined) {
  const normalised = normaliseCode(code);
  if (!normalised) return null;
  const [affiliate] = await db.select().from(affiliates).where(and(eq(affiliates.code, normalised), eq(affiliates.status, 'active')));
  return affiliate ?? null;
}

export async function submitApplication(
  db: Database,
  input: { name: string; email: string; platform: string; handle: string; audience?: string; message?: string }
) {
  const email = input.email.trim().toLowerCase();
  const [existing] = await db.select({ id: affiliateApplications.id }).from(affiliateApplications).where(eq(affiliateApplications.email, email));
  if (existing) throw new AffiliateError("You've already applied with this email. We'll be in touch soon.");
  const [row] = await db
    .insert(affiliateApplications)
    .values({ name: input.name.trim(), email, platform: input.platform, handle: input.handle.trim(), audience: input.audience ?? '', message: (input.message ?? '').slice(0, 1000) })
    .returning({ id: affiliateApplications.id });
  return { reference: `AF-${String(row.id).padStart(4, '0')}` };
}

async function uniqueCode(db: Executor, name: string) {
  const base = (name.split(/\s+/)[0] || 'PUFO').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 10) || 'PUFO';
  for (let suffix = 10; suffix < 1000; suffix += 1) {
    const code = `${base}${suffix}`;
    const [taken] = await db.select({ id: affiliates.id }).from(affiliates).where(eq(affiliates.code, code));
    if (!taken) return code;
  }
  throw new AffiliateError('Could not generate a unique affiliate code.');
}

export async function approveApplication(db: Database, applicationId: number, reviewerId: number) {
  return db.transaction(async (tx) => {
    const [application] = await tx.select().from(affiliateApplications).where(eq(affiliateApplications.id, applicationId));
    if (!application) throw new AffiliateError('Application not found.');
    if (application.status !== 'pending') throw new AffiliateError(`Application is already ${application.status}.`);
    let [affiliate] = await tx.select().from(affiliates).where(eq(affiliates.email, application.email));
    if (!affiliate) {
      [affiliate] = await tx
        .insert(affiliates)
        .values({ name: application.name, email: application.email, code: await uniqueCode(tx, application.name), platform: application.platform, handle: application.handle })
        .returning();
    }
    await tx
      .update(affiliateApplications)
      .set({ status: 'approved', affiliateId: affiliate.id, reviewedBy: reviewerId, reviewedAt: new Date().toISOString() })
      .where(eq(affiliateApplications.id, applicationId));
    return affiliate;
  });
}

export async function declineApplication(db: Database, applicationId: number, reviewerId: number) {
  const updated = await db
    .update(affiliateApplications)
    .set({ status: 'declined', reviewedBy: reviewerId, reviewedAt: new Date().toISOString() })
    .where(and(eq(affiliateApplications.id, applicationId), eq(affiliateApplications.status, 'pending')))
    .returning({ id: affiliateApplications.id });
  if (!updated.length) throw new AffiliateError('Only pending applications can be declined.');
}

/** Records commission once per order; safe to call repeatedly. */
export async function recordCommission(db: Executor, input: { orderId: number; affiliateId: number | null; subtotal: number; discount: number }) {
  if (!input.affiliateId) return;
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.id, input.affiliateId));
  if (!affiliate) return;
  const amount = Math.floor(((input.subtotal - input.discount) * affiliate.commissionBps) / 10_000);
  await db.insert(affiliateCommissions).values({ affiliateId: affiliate.id, orderId: input.orderId, amount }).onConflictDoNothing();
}

export async function voidCommission(db: Executor, orderId: number) {
  await db
    .update(affiliateCommissions)
    .set({ status: 'void' })
    .where(and(eq(affiliateCommissions.orderId, orderId), sql`${affiliateCommissions.status} != 'paid'`));
}

/**
 * What an affiliate sees in their own account: their code and commission, never customer details.
 * Matched by email, the same address they applied with.
 */
export async function getAffiliateDashboard(db: Executor, email: string) {
  const [affiliate] = await db.select().from(affiliates).where(eq(affiliates.email, email.trim().toLowerCase()));
  if (!affiliate) return null;
  const commissions = await db
    .select({ orderNumber: orders.number, placedAt: orders.createdAt, orderStatus: orders.status, amount: affiliateCommissions.amount, status: affiliateCommissions.status })
    .from(affiliateCommissions)
    .innerJoin(orders, eq(orders.id, affiliateCommissions.orderId))
    .where(eq(affiliateCommissions.affiliateId, affiliate.id))
    .orderBy(desc(affiliateCommissions.id));
  const totals = { pending: 0, payable: 0, paid: 0 };
  for (const c of commissions) {
    if (c.status === 'pending') totals.pending += c.amount;
    else if (c.status === 'approved') totals.payable += c.amount;
    else if (c.status === 'paid') totals.paid += c.amount;
  }
  const counted = commissions.filter((c) => c.status !== 'void');
  return { affiliate, totals, orderCount: counted.length, recent: counted.slice(0, 20) };
}

export async function markCommissionsPaid(db: Database, affiliateId: number) {
  return db
    .update(affiliateCommissions)
    .set({ status: 'paid', paidAt: new Date().toISOString() })
    // Only commission on delivered orders is payable.
    .where(and(eq(affiliateCommissions.affiliateId, affiliateId), eq(affiliateCommissions.status, 'approved')))
    .returning({ id: affiliateCommissions.id, amount: affiliateCommissions.amount });
}
