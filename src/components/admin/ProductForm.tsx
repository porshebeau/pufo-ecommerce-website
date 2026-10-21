'use client';

import Link from 'next/link';
import { useActionState, useState } from 'react';
import { saveProduct } from '@/app/actions/admin';
import type { FormState } from '@/app/actions/public';
import { Field } from '../forms/Field';

type Product = {
  id: number; name: string; sku: string; slug: string; categoryId: number; price: number; compareAtPrice: number | null; lowStockThreshold: number;
  status: string; pillar: string | null; tone: string; badge: string | null; shortDescription: string; description: string; materials: string;
  size: string; imageUrl: string | null; imageAlt: string | null; metaTitle: string | null; metaDescription: string | null; featured: boolean; madeByHer: boolean; stock: number;
};

const slugify = (value: string) => value.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_-]+/g, '-').slice(0, 80);

// Tone keys are stored on products; the labels name the colours they show today.
const TONE_LABELS: Record<string, string> = { lavender: 'Violet + lime', orchid: 'Bubblegum + violet', sun: 'Yellow + pink', mint: 'Green + lime', salmon: 'Coral + yellow', sky: 'Cyan + blue', blush: 'Hot pink + orange' };

export function ProductForm({ product, categories, tones, saved }: { product?: Product; categories: { id: number; name: string }[]; tones: readonly string[]; saved?: boolean }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProduct, saved ? { ok: true, message: 'Product created.' } : {});
  const v = state.values;
  const [name, setName] = useState(v?.name ?? product?.name ?? '');
  const [slug, setSlug] = useState(v?.slug ?? product?.slug ?? '');
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const [metaTitle, setMetaTitle] = useState(v?.metaTitle ?? product?.metaTitle ?? '');
  const [metaDescription, setMetaDescription] = useState(v?.metaDescription ?? product?.metaDescription ?? '');
  const [short, setShort] = useState(v?.shortDescription ?? product?.shortDescription ?? '');
  const errors = state.errors ?? {};
  const rupees = (paise?: number | null) => (paise == null ? '' : String(paise / 100));
  const previewTitle = `${metaTitle || name || 'Product name'} · PUFO`;
  const previewDescription = metaDescription || short || 'Short description appears here.';

  return (
    <form action={action} noValidate className="admin-2col">
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="admin-grid">
        <section className="panel">
          <h2>Details</h2>
          <Field name="name" label="Name" required value={name} errors={errors} onChange={(e) => { setName(e.target.value); if (!slugTouched) setSlug(slugify(e.target.value)); }} />
          <div className="form-row">
            <Field name="sku" label="SKU" required defaultValue={v?.sku ?? product?.sku} errors={errors} />
            <Field name="categoryId" label="Category" errors={errors}>
              <select name="categoryId" defaultValue={v?.categoryId ?? product?.categoryId ?? ''} required>
                <option value="" disabled>Choose</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </Field>
          </div>
          <Field name="shortDescription" label="Short description" hint="One warm, specific sentence (shown on cards)." required value={short} onChange={(e) => setShort(e.target.value)} maxLength={200} errors={errors} />
          <Field name="description" label="Full description" errors={errors}>
            <textarea name="description" rows={6} defaultValue={v?.description ?? product?.description} required />
          </Field>
          <div className="form-row">
            <Field name="size" label="Size" optional placeholder="8 cm tall" defaultValue={v?.size ?? product?.size} errors={errors} />
            <Field name="badge" label="Badge" optional placeholder="New" maxLength={24} defaultValue={v?.badge ?? product?.badge ?? ''} errors={errors} />
          </div>
          <Field name="materials" label="Materials / in the box" optional errors={errors} hint="Robots and prints: what it’s made of (e.g. 3D-printed PLA shell with electronics inside). Gift boxes: what’s inside.">
            <textarea name="materials" rows={3} defaultValue={v?.materials ?? product?.materials} />
          </Field>
        </section>

        <section className="panel">
          <h2>Search &amp; sharing</h2>
          <Field name="slug" label="URL" hint={`/products/${slug || 'your-product'}`} required value={slug} errors={errors} onChange={(e) => { setSlug(slugify(e.target.value)); setSlugTouched(true); }} />
          <Field name="metaTitle" label={`Search title (${metaTitle.length}/60)`} optional maxLength={70} value={metaTitle} onChange={(e) => setMetaTitle(e.target.value)} hint="Leave blank to use “Name — Category”." errors={errors} />
          <Field name="metaDescription" label={`Search description (${metaDescription.length}/155)`} optional errors={errors}>
            <textarea name="metaDescription" rows={3} maxLength={170} value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} placeholder="Leave blank to use the short description + price." />
          </Field>
          <div style={{ border: '1px solid var(--c-rule)', borderRadius: 'var(--r-sm)', padding: 'var(--sp-2)', background: '#fff' }} aria-label="Search result preview">
            <div style={{ fontSize: 12, color: '#4d5156' }}>pufo.in › products › {slug || '…'}</div>
            <div style={{ color: '#1a0dab', fontSize: 18, lineHeight: 1.3, overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis' }}>{previewTitle}</div>
            <div style={{ fontSize: 13, color: '#4d5156' }}>{previewDescription.slice(0, 160)}{previewDescription.length > 160 ? '…' : ''}</div>
          </div>
        </section>
      </div>

      <div className="admin-grid">
        <section className="panel">
          <h2>Price &amp; status</h2>
          <div className="form-row">
            <Field name="price" label="Price (₹)" type="number" min={0} step="1" required defaultValue={v?.price ?? rupees(product?.price)} errors={errors} />
            <Field name="compareAtPrice" label="Compare at (₹)" type="number" min={0} step="1" optional defaultValue={v?.compareAtPrice ?? rupees(product?.compareAtPrice)} errors={errors} />
          </div>
          <Field name="status" label="Status" errors={errors}>
            <select name="status" defaultValue={v?.status ?? product?.status ?? 'draft'}>
              <option value="active">Active — visible in store</option>
              <option value="draft">Draft — hidden</option>
              <option value="archived">Archived</option>
            </select>
          </Field>
          <div className="form-row">
            <Field name="pillar" label="Pillar" optional errors={errors}>
              <select name="pillar" defaultValue={v?.pillar ?? product?.pillar ?? ''}>
                <option value="">None</option><option value="play">Play</option><option value="craft">Craft</option><option value="company">Company</option>
              </select>
            </Field>
            <Field name="tone" label="Colour tone" errors={errors}>
              <select name="tone" defaultValue={v?.tone ?? product?.tone ?? 'lavender'}>{tones.map((t) => <option key={t} value={t}>{TONE_LABELS[t] ?? t}</option>)}</select>
            </Field>
          </div>
          <label className="check"><input type="checkbox" name="featured" defaultChecked={v ? v.featured === 'on' : product?.featured} /> Feature on the homepage</label>
          <label className="check"><input type="checkbox" name="madeByHer" defaultChecked={v ? v.madeByHer === 'on' : product?.madeByHer} /> Made by her: has crochet flowers made by single mothers and rural women (listed under “Made by her” in corporate gifting)</label>
        </section>

        <section className="panel">
          <h2>Stock</h2>
          {product ? (
            <p className="field-hint" style={{ marginBottom: 'var(--sp-2)' }}>In stock: <strong>{product.stock}</strong>. Change it in <Link href="/admin/inventory" style={{ textDecoration: 'underline' }}>Inventory</Link> so every change is logged.</p>
          ) : (
            <Field name="openingStock" label="Opening stock" type="number" min={0} step="1" defaultValue="0" errors={errors} />
          )}
          <Field name="lowStockThreshold" label="Low-stock alert at" type="number" min={0} step="1" defaultValue={v?.lowStockThreshold ?? product?.lowStockThreshold ?? 5} errors={errors} />
        </section>

        <section className="panel">
          <h2>Image</h2>
          {product?.imageUrl && (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={product.imageUrl} alt="" style={{ borderRadius: 'var(--r-sm)', marginBottom: 'var(--sp-1)', maxHeight: 180 }} />
              <label className="check"><input type="checkbox" name="removeImage" /> Remove image</label>
            </>
          )}
          <Field name="image" label="Upload photo" type="file" accept="image/jpeg,image/png,image/webp,image/avif" hint="JPG, PNG, WebP or AVIF up to 4 MB. Without a photo, the brand arch artwork is shown." errors={errors} />
          <Field name="imageAlt" label="Alt text" optional hint="Describe the photo for screen readers and image search." defaultValue={v?.imageAlt ?? product?.imageAlt ?? ''} errors={errors} />
        </section>

        <div className="panel" style={{ position: 'sticky', bottom: 0 }}>
          <button type="submit" className="btn-primary btn-block" disabled={pending}>{pending ? 'Saving…' : product ? 'Save changes' : 'Create product'}</button>
          <p role="status" className={`form-status ${state.ok ? '' : 'error'}`}>{state.message}</p>
          {product && product.status === 'active' && <p className="field-hint"><Link href={`/products/${product.slug}`} target="_blank" style={{ textDecoration: 'underline' }}>View in store ↗</Link></p>}
        </div>
      </div>
    </form>
  );
}
