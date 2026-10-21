import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/forms/AuthForm';
import { Droplet } from '@/components/Characters';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Log in', robots: { index: false, follow: true } };

export default async function Page({ searchParams }: PageProps<'/login'>) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect('/account');
  return (
    <div className="page-wrap auth-wrap" style={{ maxWidth: 480 }}>
      <Droplet className="auth-mascot-left" />
      <header className="page-head" style={{ textAlign: 'center' }}>
        <p className="sec-eyebrow">Your PUFO account</p>
        <h1>Welcome back.</h1>
      </header>
      <AuthForm mode="login" next={typeof next === 'string' ? next : undefined} />
    </div>
  );
}
