'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { login, register, type FormState } from '@/app/actions/public';
import { Field } from './Field';

export function AuthForm({ mode, next }: { mode: 'login' | 'register'; next?: string }) {
  const [state, action, pending] = useActionState<FormState, FormData>(mode === 'login' ? login : register, {});
  const errors = state.errors ?? {};
  return (
    <form action={action} className="card-panel" noValidate>
      {next && <input type="hidden" name="next" value={next} />}
      {mode === 'register' && <Field name="name" label="Your name" autoComplete="name" required defaultValue={state.values?.name} errors={errors} />}
      <Field name="email" label="Email" type="email" autoComplete="email" required defaultValue={state.values?.email} errors={errors} />
      <Field name="password" label="Password" type="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required
        hint={mode === 'register' ? 'At least 10 characters.' : undefined} errors={errors} />
      <button type="submit" className="btn-primary btn-block" disabled={pending}>{mode === 'login' ? 'Log in' : 'Create account'}</button>
      <p role="alert" className="form-status error">{state.message}</p>
      <p className="field-hint" style={{ textAlign: 'center' }}>
        {mode === 'login' ? <>New here? <Link href={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`} style={{ textDecoration: 'underline' }}>Create an account</Link></> : <>Already have an account? <Link href="/login" style={{ textDecoration: 'underline' }}>Log in</Link></>}
      </p>
    </form>
  );
}
