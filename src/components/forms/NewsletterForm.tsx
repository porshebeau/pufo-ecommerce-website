'use client';

import { useActionState, useEffect } from 'react';
import { track } from '@/lib/analytics';
import { subscribeNewsletter, type FormState } from '@/app/actions/public';

export function NewsletterForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(subscribeNewsletter, {});
  useEffect(() => {
    if (state.ok) track('sign_up', { method: 'newsletter' });
  }, [state.ok]);
  if (state.ok) return <p className="footer-tag" role="status">{state.message}</p>;
  return (
    <form action={action} className="inline-form" aria-label="Newsletter sign-up">
      <label htmlFor="newsletter-email" className="visually-hidden">Email address</label>
      <input id="newsletter-email" name="email" type="email" required placeholder="Your email for little notes" autoComplete="email"
        style={{ padding: '0.6rem 1rem', borderRadius: 'var(--r-pill)', border: '1px solid rgba(var(--paper-rgb),0.25)', background: 'rgba(var(--paper-rgb),0.08)', color: 'var(--paper)', minWidth: 0, flex: 1 }} />
      <button type="submit" className="btn-sm" style={{ background: 'var(--paper)', color: 'var(--ink)' }} disabled={pending}>Join</button>
      {state.message && <p role="status" style={{ width: '100%', fontSize: '0.8rem', opacity: 0.8 }}>{state.message}</p>}
    </form>
  );
}
