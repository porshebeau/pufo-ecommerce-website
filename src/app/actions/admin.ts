'use server';

import bcrypt from 'bcryptjs';
import { and, eq, ne } from 'drizzle-orm';
import { mkdir, writeFile } from 'node:fs/promises';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { after } from 'next/server';
import { redirect } from 'next/navigation';
import { getDb } from '@/db/client';
import { affiliates, categories, ORDER_EMAIL_KINDS, products, users } from '@/db/schema';
import { AffiliateError, approveApplication, declineApplication, markCommissionsPaid } from '@/lib/affiliates';
import { requireStaff } from '@/lib/auth';
import { affiliateWelcomeEmail, sendEmail } from '@/lib/email';
import { changeStock, StockError } from '@/lib/inventory';
import { rupeesToPaise } from '@/lib/money';
import { sendOrderEmail, sendOrderEmails } from '@/lib/order-emails';
import { OrderError, updateOrderStatus } from '@/lib/orders';
import { categorySchema, fieldErrors, orderStatusSchema, productSchema, staffSchema, stockAdjustmentSchema } from '@/lib/validation';
import type { FormState } from './public';

function refreshStorefront(slug?: string) {
  revalidatePath('/', 'layout');
  if (slug) revalidatePath(`/products/${slug}`);
}

const IMAGE_TYPES: Record<string, string> = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/avif': '.avif' };

async function saveUpload(file: FormDataEntryValue | null) {
  if (!(file instanceof File) || file.size === 0) return null;
  const ext = IMAGE_TYPES[file.type];
  if (!ext) throw new Error('Images must be JPG, PNG, WebP or AVIF.');
  if (file.size > 4 * 1024 * 1024) throw new Error('Images must be 4 MB or smaller.');
  const name = `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
  const dir = path.join(process.cwd(), 'public', 'uploads');
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));
  return `/uploads/${name}`;
}

export async function saveProduct(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff('products');
  const id = Number(formData.get('id')) || null;
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === 'string'));
  const parsed = productSchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: 'A few fields need a second look.', values: raw as Record<string, string> };
  const data = parsed.data;
  const db = getDb();

  const clash = await db.select({ id: products.id, sku: products.sku, slug: products.slug }).from(products)
    .where(and(id ? ne(products.id, id) : undefined, eq(products.sku, data.sku)));
  if (clash.length) return { errors: { sku: 'Another product already uses this SKU.' }, values: raw as Record<string, string> };
  const slugClash = await db.select({ id: products.id }).from(products).where(and(id ? ne(products.id, id) : undefined, eq(products.slug, data.slug)));
  if (slugClash.length) return { errors: { slug: 'Another product already uses this URL.' }, values: raw as Record<string, string> };

  let imageUrl: string | null | undefined;
  try {
    imageUrl = await saveUpload(formData.get('image'));
  } catch (error) {
    return { errors: { image: (error as Error).message }, values: raw as Record<string, string> };
  }

  const values = {
    name: data.name, sku: data.sku, slug: data.slug, categoryId: data.categoryId,
    price: rupeesToPaise(data.price),
    compareAtPrice: data.compareAtPrice === '' || data.compareAtPrice === undefined ? null : rupeesToPaise(data.compareAtPrice),
    lowStockThreshold: data.lowStockThreshold, status: data.status, pillar: data.pillar || null, tone: data.tone,
    badge: data.badge || null, shortDescription: data.shortDescription, description: data.description,
    materials: data.materials ?? '', size: data.size ?? '', imageAlt: data.imageAlt || null,
    metaTitle: data.metaTitle || null, metaDescription: data.metaDescription || null, featured: data.featured === 'on', madeByHer: data.madeByHer === 'on',
    updatedAt: new Date().toISOString(),
    ...(imageUrl ? { imageUrl } : {}),
    ...(formData.get('removeImage') === 'on' && !imageUrl ? { imageUrl: null } : {})
  };

  let productId = id;
  if (id) {
    const [previous] = await db.select({ slug: products.slug }).from(products).where(eq(products.id, id));
    await db.update(products).set(values).where(eq(products.id, id));
    if (previous && previous.slug !== data.slug) revalidatePath(`/products/${previous.slug}`);
  } else {
    const openingStock = Math.max(0, Math.floor(Number(formData.get('openingStock')) || 0));
    const [created] = await db.insert(products).values({ ...values, stock: 0 }).returning({ id: products.id });
    productId = created.id;
    if (openingStock > 0) await changeStock(db, { productId, delta: openingStock, reason: 'restock', note: 'Opening stock', userId: user.id });
  }
  refreshStorefront(data.slug);
  revalidatePath('/admin/products');
  if (!id) redirect(`/admin/products/${productId}?saved=1`);
  return { ok: true, message: 'Saved. The storefront is updated.' };
}

export async function adjustStock(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff('inventory');
  const parsed = stockAdjustmentSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: Object.values(fieldErrors(parsed.error))[0] };
  try {
    const stock = await changeStock(getDb(), { ...parsed.data, userId: user.id });
    refreshStorefront();
    revalidatePath('/admin/inventory');
    return { ok: true, message: `Stock is now ${stock}.` };
  } catch (error) {
    if (error instanceof StockError) return { message: error.message };
    throw error;
  }
}

export async function setOrderStatus(_: FormState, formData: FormData): Promise<FormState> {
  const user = await requireStaff('orders');
  const parsed = orderStatusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { message: 'Choose a valid status.' };
  try {
    const db = getDb();
    const order = await updateOrderStatus(db, { ...parsed.data, userId: user.id, trackingNumber: parsed.data.trackingNumber });
    if (order.status === 'cancelled') refreshStorefront();
    if (order.status === 'shipped' || order.status === 'cancelled') after(() => sendOrderEmails(db, order.id, [order.status as 'shipped' | 'cancelled']));
    revalidatePath('/admin/orders');
    revalidatePath(`/admin/orders/${order.id}`);
    return { ok: true, message: `Order ${order.number} is now ${order.status}.` };
  } catch (error) {
    if (error instanceof OrderError) return { message: error.message };
    throw error;
  }
}

const EMAIL_NOTICE = { sent: 'Email sent.', not_sent: 'Not sent: add RESEND_API_KEY to turn email on.', failed: 'Sending failed; check the Resend dashboard.', skipped: 'Nothing to send for this order.' } as const;

export async function resendOrderEmail(_: FormState, formData: FormData): Promise<FormState> {
  await requireStaff('orders');
  const orderId = Number(formData.get('orderId'));
  const kind = formData.get('kind');
  if (!Number.isInteger(orderId) || !ORDER_EMAIL_KINDS.includes(kind as never)) return { message: 'Choose an email to send.' };
  const outcome = await sendOrderEmail(getDb(), orderId, kind as (typeof ORDER_EMAIL_KINDS)[number], { force: true });
  revalidatePath(`/admin/orders/${orderId}`);
  return { ok: outcome === 'sent', message: EMAIL_NOTICE[outcome] };
}

export async function reviewApplication(formData: FormData) {
  const user = await requireStaff('affiliates');
  const id = Number(formData.get('applicationId'));
  const decision = formData.get('decision');
  let notice = '';
  try {
    if (decision === 'approve') {
      const affiliate = await approveApplication(getDb(), id, user.id);
      notice = `Approved — code ${affiliate.code}. ${await welcomeNotice(affiliate)}`;
    } else {
      await declineApplication(getDb(), id, user.id);
      notice = 'Application declined';
    }
  } catch (error) {
    if (!(error instanceof AffiliateError)) throw error;
    notice = error.message;
  }
  revalidatePath('/admin/affiliates');
  redirect(`/admin/affiliates?notice=${encodeURIComponent(notice)}`);
}

async function welcomeNotice(affiliate: typeof affiliates.$inferSelect) {
  const result = await sendEmail(affiliateWelcomeEmail(affiliate));
  return result.sent
    ? `Welcome email sent to ${affiliate.email}.`
    : `Welcome email not sent (${result.reason}). Share the code and link with them yourself.`;
}

export async function resendAffiliateWelcome(formData: FormData) {
  await requireStaff('affiliates');
  const [affiliate] = await getDb().select().from(affiliates).where(eq(affiliates.id, Number(formData.get('affiliateId'))));
  const notice = affiliate ? await welcomeNotice(affiliate) : 'Affiliate not found.';
  redirect(`/admin/affiliates?notice=${encodeURIComponent(notice)}`);
}

export async function payAffiliate(formData: FormData) {
  await requireStaff('affiliates');
  const paid = await markCommissionsPaid(getDb(), Number(formData.get('affiliateId')));
  revalidatePath('/admin/affiliates');
  redirect(`/admin/affiliates?notice=${encodeURIComponent(paid.length ? `Marked ${paid.length} commission${paid.length > 1 ? 's' : ''} paid` : 'Nothing payable yet')}`);
}

export async function createStaff(_: FormState, formData: FormData): Promise<FormState> {
  await requireStaff('team');
  const parsed = staffSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { errors: fieldErrors(parsed.error) };
  const db = getDb();
  const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, parsed.data.email));
  if (existing) {
    await db.update(users).set({ role: parsed.data.role, updatedAt: new Date().toISOString() }).where(eq(users.id, existing.id));
    revalidatePath('/admin/team');
    return { ok: true, message: `${parsed.data.email} already had an account — role updated to ${parsed.data.role}.` };
  }
  await db.insert(users).values({ name: parsed.data.name, email: parsed.data.email, role: parsed.data.role, passwordHash: await bcrypt.hash(parsed.data.password, 12) });
  revalidatePath('/admin/team');
  return { ok: true, message: `${parsed.data.name} can now sign in.` };
}

export async function changeRole(formData: FormData) {
  const actor = await requireStaff('team');
  const id = Number(formData.get('userId'));
  const role = String(formData.get('role'));
  if (id === actor.id) redirect('/admin/team?notice=' + encodeURIComponent('You can’t change your own role.'));
  const parsed = staffSchema.shape.role.safeParse(role);
  if (!parsed.success && role !== 'customer') redirect('/admin/team');
  await getDb().update(users).set({ role: role as never, updatedAt: new Date().toISOString() }).where(eq(users.id, id));
  revalidatePath('/admin/team');
  redirect('/admin/team?notice=' + encodeURIComponent('Role updated'));
}

export async function saveCategory(_: FormState, formData: FormData): Promise<FormState> {
  await requireStaff('products');
  const id = Number(formData.get('id'));
  const raw = Object.fromEntries([...formData.entries()].filter(([, v]) => typeof v === 'string')) as Record<string, string>;
  const parsed = categorySchema.safeParse(raw);
  if (!parsed.success) return { errors: fieldErrors(parsed.error), message: 'A few fields need a second look.', values: raw };
  const data = parsed.data;
  const [category] = await getDb().update(categories).set({
    headline: data.headline ?? '', description: data.description, intro: data.intro ?? '',
    metaTitle: data.metaTitle || null, metaDescription: data.metaDescription || null, updatedAt: new Date().toISOString()
  }).where(eq(categories.id, id)).returning({ slug: categories.slug });
  if (!category) return { message: 'Category not found.' };
  refreshStorefront();
  revalidatePath(`/shop/${category.slug}`);
  return { ok: true, message: 'Saved. The category page is updated.' };
}
