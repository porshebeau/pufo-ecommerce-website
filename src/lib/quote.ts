import { inArray } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { products } from '../db/schema.ts';
import { findActiveAffiliateByCode } from './affiliates.ts';
import { computeTotals } from './money.ts';

/** Server-side price check for the cart and checkout summary (never trusts client prices). */
export async function quoteCart(db: Database, input: { items: { productId: number; qty: number }[]; code?: string | null; paymentMethod: 'razorpay' | 'cod' }) {
  const ids = [...new Set(input.items.map((item) => item.productId))].filter(Number.isInteger);
  const rows = ids.length ? await db.select().from(products).where(inArray(products.id, ids)) : [];
  const byId = new Map(rows.map((row) => [row.id, row]));
  const lines = input.items.map((item) => {
    const product = byId.get(item.productId);
    if (!product || product.status !== 'active') return { productId: item.productId, available: false as const, qty: item.qty };
    const qty = Math.min(item.qty, 20);
    return { productId: product.id, available: true as const, name: product.name, slug: product.slug, tone: product.tone, unitPrice: product.price, qty, stock: product.stock, lineTotal: product.price * qty, enoughStock: product.stock >= qty };
  });
  const subtotal = lines.reduce((sum, line) => sum + (line.available ? line.lineTotal : 0), 0);
  const affiliate = input.code ? await findActiveAffiliateByCode(db, input.code) : null;
  return {
    lines,
    code: input.code ? { value: input.code.toUpperCase(), valid: Boolean(affiliate), discountBps: affiliate?.discountBps ?? 0 } : null,
    totals: computeTotals({ subtotal, discountBps: affiliate?.discountBps ?? 0, paymentMethod: input.paymentMethod })
  };
}
