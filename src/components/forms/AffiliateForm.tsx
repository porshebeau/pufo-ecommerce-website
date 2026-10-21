'use client';

import { useActionState, useEffect } from 'react';
import { track } from '@/lib/analytics';
import { applyAffiliate, type FormState } from '@/app/actions/public';
import { Field } from './Field';

export function AffiliateForm() {
  const [state, action, pending] = useActionState<FormState, FormData>(applyAffiliate, {});
  useEffect(() => {
    if (state.ok) track('generate_lead', { lead_source: 'affiliate_application' });
  }, [state.ok]);
  if (state.ok) {
    return (
      <div className="card-panel empty-state" role="status">
        <p className="sec-eyebrow">Application {state.reference}</p>
        <h3 className="sec-h" style={{ fontSize: 'var(--step-3)' }}>Thank you, {state.message}.</h3>
        <p style={{ color: 'rgba(var(--ink-rgb),0.72)' }}>We read every application and will reply within 5 working days.</p>
        <div className="creative-xo">Xo</div>
      </div>
    );
  }
  const errors = state.errors ?? {};
  const v = state.values ?? {};
  return (
    <form action={action} className="card-panel" noValidate>
      <div className="form-row">
        <Field name="name" label="Your name" autoComplete="name" required defaultValue={v.name} errors={errors} />
        <Field name="email" label="Email" type="email" autoComplete="email" required defaultValue={v.email} errors={errors} />
      </div>
      <div className="form-row">
        <Field name="platform" label="Where you share" errors={errors}>
          <select name="platform" required defaultValue={v.platform ?? ''}>
            <option value="" disabled>Choose one</option>
            <option value="instagram">Instagram</option>
            <option value="youtube">YouTube</option>
            <option value="blog">Blog or newsletter</option>
            <option value="community">Community or group</option>
            <option value="other">Somewhere else</option>
          </select>
        </Field>
        <Field name="audience" label="Audience size" optional errors={errors}>
          <select name="audience" defaultValue={v.audience ?? ''}>
            <option value="">Prefer not to say</option>
            <option value="under-1k">Under 1k</option>
            <option value="1k-10k">1k – 10k</option>
            <option value="10k-50k">10k – 50k</option>
            <option value="50k-plus">50k+</option>
          </select>
        </Field>
      </div>
      <Field name="handle" label="Handle or link" placeholder="@yourname or https://" required defaultValue={v.handle} errors={errors} />
      <Field name="message" label="Why PUFO?" optional errors={errors}>
        <textarea name="message" maxLength={1000} defaultValue={v.message} placeholder="A line or two about you and the people you create for." />
      </Field>
      <label className="check">
        <input type="checkbox" name="consent" required aria-invalid={errors.consent ? true : undefined} />
        <span>I’m happy for PUFO to contact me about the affiliate programme.</span>
      </label>
      {errors.consent && <p className="field-error" style={{ marginTop: -12, marginBottom: 12 }}>{errors.consent}</p>}
      <button type="submit" className="btn-primary btn-block" disabled={pending}>{pending ? 'Sending…' : 'Send my application'}</button>
      <p role="alert" className="form-status error">{state.message}</p>
    </form>
  );
}
