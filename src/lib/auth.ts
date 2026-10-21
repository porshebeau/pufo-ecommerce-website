import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { eq } from 'drizzle-orm';
import { cache } from 'react';
import { getDb } from '@/db/client';
import { users } from '@/db/schema';
import { can, isStaff, type AdminModule } from './permissions';
import { SESSION_COOKIE, SESSION_MAX_AGE, signSession, verifySession, type SessionPayload } from './session';

export async function startSession(payload: SessionPayload) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession(payload), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** The signed-in user, re-read from the database so role changes and deletions apply immediately. */
export const getCurrentUser = cache(async () => {
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const [user] = await getDb()
    .select({ id: users.id, email: users.email, name: users.name, role: users.role, phone: users.phone })
    .from(users)
    .where(eq(users.id, session.userId));
  return user ?? null;
});

export async function requireUser(next = '/account') {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

/** Guards admin pages and server actions. Always call this in the action itself, not only in the layout. */
export async function requireStaff(module: AdminModule) {
  const user = await getCurrentUser();
  if (!user) redirect('/login?next=/admin');
  if (!isStaff(user.role)) redirect('/account');
  if (!can(user.role, module)) redirect('/admin?denied=1');
  return user;
}
