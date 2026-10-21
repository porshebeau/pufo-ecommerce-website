'use server';

import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getDb } from '@/db/client';
import { newsletterSubscribers, users } from '@/db/schema';
import { AffiliateError, submitApplication } from '@/lib/affiliates';
import { endSession, startSession } from '@/lib/auth';
import { isStaff } from '@/lib/permissions';
import { affiliateApplicationSchema, fieldErrors, loginSchema, registerSchema } from '@/lib/validation';

export type FormState = { ok?: boolean; message?: string; errors?: Record<string, string>; reference?: string; values?: Record<string, string> };

function values(formData: FormData) {
  return Object.fromEntries([...formData.entries()].filter(([key, value]) => typeof value === 'string' && !key.startsWith('$') && key !== 'password').map(([k, v]) => [k, String(v)]));
}

export async function subscribeNewsletter(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = z.object({ email: z.string().trim().toLowerCase().pipe(z.email()) }).safeParse({ email: formData.get('email') });
  if (!parsed.success) return { message: 'That email doesn’t look quite right.', errors: { email: 'invalid' } };
  await getDb().insert(newsletterSubscribers).values({ email: parsed.data.email }).onConflictDoNothing();
  return { ok: true, message: 'You’re on the list. Little notes are on their way. Xo' };
}

export async function applyAffiliate(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = affiliateApplicationSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: 'A few details need a second look.', values: values(formData) };
  try {
    const { reference } = await submitApplication(getDb(), parsed.data);
    return { ok: true, reference, message: parsed.data.name.split(' ')[0] };
  } catch (error) {
    if (error instanceof AffiliateError) return { message: error.message, values: values(formData) };
    throw error;
  }
}

function safeNext(next: FormDataEntryValue | null, fallback: string) {
  const value = String(next ?? '');
  return value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: values(formData) };
  const [user] = await getDb().select().from(users).where(eq(users.email, parsed.data.email));
  // Compare against a dummy hash when the user doesn't exist so response time doesn't reveal which emails are registered.
  const valid = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? '$2b$12$WVpGwWy6U.TPKSFpXozsA.3QkParHnOl6yNDgxmTXK1QRPZT/.BA2');
  if (!user || !valid) return { message: 'That email and password don’t match.', values: values(formData) };
  await startSession({ userId: user.id, role: user.role });
  redirect(safeNext(formData.get('next'), isStaff(user.role) ? '/admin' : '/account'));
}

export async function register(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error), values: values(formData) };
  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email));
  if (existing) return { message: 'There’s already an account with this email. Try logging in.', values: values(formData) };
  const [user] = await db
    .insert(users)
    .values({ email: parsed.data.email, name: parsed.data.name, passwordHash: await bcrypt.hash(parsed.data.password, 12), role: 'customer' })
    .returning({ id: users.id, role: users.role });
  await startSession({ userId: user.id, role: user.role });
  redirect(safeNext(formData.get('next'), '/account'));
}

export async function logout() {
  await endSession();
  redirect('/');
}
