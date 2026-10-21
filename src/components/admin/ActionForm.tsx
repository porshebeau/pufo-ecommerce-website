'use client';

import { useActionState } from 'react';
import type { FormState } from '@/app/actions/public';

type Action = (state: FormState, formData: FormData) => Promise<FormState>;

/** Small inline form for admin actions that report a status message. */
export function ActionForm({ action, children, className = 'inline-form' }: { action: Action; children: React.ReactNode; className?: string }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(action, {});
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      {children}
      {state.message && <span role="status" className={state.ok ? 'field-hint' : 'field-error'} style={{ width: '100%' }}>{state.message}</span>}
    </form>
  );
}
