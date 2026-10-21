import { z } from 'zod';
import { AFFILIATE_PLATFORMS } from './affiliates.ts';
import { MOVEMENT_REASONS, ORDER_STATUS, PILLARS, PRODUCT_STATUS, ROLES, TONES } from '../db/schema.ts';

const trimmed = (max: number) => z.string().trim().max(max);
const required = (label: string, max = 120) => z.string().trim().min(1, `${label} is required.`).max(max);
const email = z.string().trim().toLowerCase().pipe(z.email('That email doesn’t look quite right.'));

export const INDIAN_STATES = [
  'Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh',
  'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir',
  'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya',
  'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal'
] as const;

export const checkoutSchema = z.object({
  items: z.array(z.object({ productId: z.number().int().positive(), qty: z.number().int().min(1).max(20) })).min(1, 'Your cart is waiting. Add something beautiful.').max(50),
  customer: z.object({
    email,
    name: required('Name', 80),
    phone: z.string().trim().regex(/^(\+91[\s-]?)?[6-9]\d{9}$/, 'Use a 10-digit Indian mobile number.'),
    addressLine1: required('Address', 160),
    addressLine2: trimmed(160).optional(),
    city: required('City', 60),
    state: z.enum(INDIAN_STATES, 'Choose your state.'),
    postcode: z.string().trim().regex(/^[1-9]\d{5}$/, 'Use a 6-digit PIN code.')
  }),
  paymentMethod: z.enum(['razorpay', 'cod']),
  code: trimmed(20).optional(),
  giftNote: trimmed(300).optional()
});

export const affiliateApplicationSchema = z.object({
  name: required('Your name', 80),
  email,
  platform: z.enum(AFFILIATE_PLATFORMS, 'Please choose where you share.'),
  handle: required('Your handle or link', 200),
  audience: z.enum(['', 'under-1k', '1k-10k', '10k-50k', '50k-plus']).default(''),
  message: trimmed(1000).default(''),
  consent: z.literal('on', 'Tick the box so we can reach you about your application.')
});

export const registerSchema = z.object({
  name: required('Name', 80),
  email,
  password: z.string().min(10, 'Use at least 10 characters.').max(200)
});

export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password.').max(200) });

const slug = z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and hyphens.').max(80);
const rupees = z.coerce.number().min(0, 'Price can’t be negative.').max(1_000_000);

export const categorySchema = z.object({
  headline: trimmed(120).optional(),
  description: required('Short description', 300),
  intro: trimmed(4000).optional(),
  metaTitle: trimmed(70).optional(),
  metaDescription: trimmed(170).optional()
});

export const productSchema = z.object({
  name: required('Name', 120),
  sku: z.string().trim().toUpperCase().regex(/^[A-Z0-9-]{3,30}$/, 'Use 3–30 letters, numbers or hyphens.'),
  slug,
  categoryId: z.coerce.number().int().positive('Choose a category.'),
  price: rupees,
  compareAtPrice: z.union([z.literal(''), rupees]).optional(),
  lowStockThreshold: z.coerce.number().int().min(0).max(10_000),
  status: z.enum(PRODUCT_STATUS),
  pillar: z.union([z.literal(''), z.enum(PILLARS)]).optional(),
  tone: z.enum(TONES),
  badge: trimmed(24).optional(),
  shortDescription: required('Short description', 200),
  description: required('Description', 4000),
  materials: trimmed(1000).optional(),
  size: trimmed(60).optional(),
  imageAlt: trimmed(160).optional(),
  metaTitle: trimmed(70).optional(),
  metaDescription: trimmed(170).optional(),
  featured: z.literal('on').optional(),
  madeByHer: z.literal('on').optional()
});

export const stockAdjustmentSchema = z.object({
  productId: z.coerce.number().int().positive(),
  delta: z.coerce.number().int().refine((value) => value !== 0, 'Enter a non-zero amount.'),
  reason: z.enum(MOVEMENT_REASONS).refine((value) => value !== 'sale' && value !== 'cancel', 'Sales and cancellations are recorded automatically.'),
  note: trimmed(200).optional()
});

export const orderStatusSchema = z.object({
  orderId: z.coerce.number().int().positive(),
  status: z.enum(ORDER_STATUS),
  trackingNumber: trimmed(60).optional()
});

export const staffSchema = z.object({
  name: required('Name', 80),
  email,
  role: z.enum(ROLES).refine((role) => role !== 'customer', 'Choose a staff role.'),
  password: z.string().min(12, 'Use at least 12 characters.').max(200)
});

/** First error message per field, for showing next to inputs. */
export function fieldErrors(error: z.ZodError) {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || 'form';
    out[key] ??= issue.message;
  }
  return out;
}
