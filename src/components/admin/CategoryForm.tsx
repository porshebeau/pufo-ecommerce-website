'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { saveCategory } from '@/app/actions/admin';
import type { FormState } from '@/app/actions/public';
import { Field } from '../forms/Field';

type Category = { id: number; slug: string; name: string; headline: string; description: string; intro: string; metaTitle: string | null; metaDescription: string | null };

export function CategoryForm({ category }: { category: Category }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveCategory, {});
  const v = state.values;
  const errors = state.errors ?? {};
  const [metaTitle, setMetaTitle] = useState(v?.metaTitle ?? category.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(v?.metaDescription ?? category.metaDescription ?? '');
  const [description, setDescription] = useState(v?.description ?? category.description);
  const previewTitle = `${metaTitle || `${category.name} — 3D printed in India`} · PUFO`;
  const previewDescription = metaDescription || description;

  return (
    <form action={action} noValidate className="admin-2col">
      <input type="hidden" name="id" value={category.id} />
      <div className="admin-grid">
        <section className="panel">
          <h2>On the page</h2>
          <Field name="headline" label="Headline" optional defaultValue={v?.headline ?? category.headline} errors={errors} hint="The big line at the top of the category page." />
          <Field name="description" label="Short description" value={description} onChange={(e) => setDescription(e.target.value)} errors={errors} hint="One line under the headline." />
          <Field name="intro" label="About this category" optional errors={errors} hint="Shown below the products. Leave a blank line between paragraphs.">
            <textarea name="intro" rows={10} defaultValue={v?.intro ?? category.intro} />
          </Field>
        </section>
      </div>
      <div className="admin-grid">
        <section className="panel">
          <h2>In Google</h2>
          <Field name="metaTitle" label="Search title" optional value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} errors={errors} maxLength={70}
            hint={`${previewTitle.length} characters with “ · PUFO”. Keep it under 60.`} />
          <Field name="metaDescription" label="Search description" optional errors={errors} hint={`${metaDescription.length} characters. Keep it under 155.`}>
            <textarea name="metaDescription" rows={3} maxLength={170} value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />
          </Field>
          <div style={{ border: '1px solid var(--c-rule)', borderRadius: 'var(--r-sm)', padding: 'var(--sp-2)', background: '#fff' }} aria-label="Search result preview">
            <div style={{ fontSize: 12, color: '#4d5156' }}>pufo.in › shop › {category.slug}</div>
            <div style={{ color: '#1a0dab', fontSize: 18, lineHeight: 1.3, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{previewTitle}</div>
            <div style={{ fontSize: 13, color: '#4d5156' }}>{previewDescription.slice(0, 160)}{previewDescription.length > 160 ? '…' : ''}</div>
          </div>
        </section>
        <div className="inline-form">
          <button type="submit" className="btn-primary" disabled={pending}>{pending ? 'Saving…' : 'Save category'}</button>
          <Link href={`/shop/${category.slug}`} className="btn-sm ghost" target="_blank">View page</Link>
        </div>
        <p role="status" className={`form-status${state.ok ? '' : state.message ? ' error' : ''}`}>{state.message}</p>
      </div>
    </form>
  );
}
