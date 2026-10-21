import { and, eq, gte, sql } from 'drizzle-orm';
import type { Database } from '../db/client.ts';
import { inventoryMovements, products, MOVEMENT_REASONS } from '../db/schema.ts';

export type Executor = Database | Parameters<Parameters<Database['transaction']>[0]>[0];
export type MovementReason = (typeof MOVEMENT_REASONS)[number];

export class StockError extends Error {}

/**
 * Atomically changes stock and records the movement. A negative delta only
 * succeeds when enough stock exists, so concurrent checkouts cannot oversell.
 */
export async function changeStock(
  db: Executor,
  input: { productId: number; delta: number; reason: MovementReason; note?: string | null; orderId?: number | null; userId?: number | null }
) {
  if (!Number.isInteger(input.delta) || input.delta === 0) throw new StockError('Stock change must be a whole, non-zero number.');
  const conditions = input.delta < 0 ? and(eq(products.id, input.productId), gte(products.stock, -input.delta)) : eq(products.id, input.productId);
  const updated = await db
    .update(products)
    .set({ stock: sql`${products.stock} + ${input.delta}`, updatedAt: sql`(strftime('%Y-%m-%dT%H:%M:%fZ','now'))` })
    .where(conditions)
    .returning({ stock: products.stock, name: products.name });
  if (!updated.length) {
    const [product] = await db.select({ name: products.name, stock: products.stock }).from(products).where(eq(products.id, input.productId));
    if (!product) throw new StockError('Product not found.');
    throw new StockError(`Only ${product.stock} of ${product.name} left.`);
  }
  await db.insert(inventoryMovements).values({
    productId: input.productId,
    delta: input.delta,
    stockAfter: updated[0].stock,
    reason: input.reason,
    note: input.note ?? null,
    orderId: input.orderId ?? null,
    userId: input.userId ?? null
  });
  return updated[0].stock;
}
