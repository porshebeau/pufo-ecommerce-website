import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { AuthForm } from '@/components/forms/AuthForm';
import { Starry } from '@/components/Characters';
import { getCurrentUser } from '@/lib/auth';

export const metadata: Metadata = { title: 'Create an account', robots: { index: false, follow: true } };

export default async function Page({ searchParams }: PageProps<'/register'>) {
  const { next } = await searchParams;
  if (await getCurrentUser()) redirect('/account');
  return (
    <div className="page-wrap auth-wrap" style={{ maxWidth: 480 }}>
      <Starry className="auth-mascot-right" />
      <header className="page-head" style={{ textAlign: 'center' }}>
        <p className="sec-eyebrow">Your PUFO account</p>
        <h1>Join PUFO.</h1>
      </header>
      <AuthForm mode="register" next={typeof next === 'string' ? next : undefined} />
    </div>
  );
}
