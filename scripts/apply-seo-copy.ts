/**
 * Writes the approved search copy (scripts/seo-copy.ts) into the database.
 * Only fills fields that are empty, so edits made in admin are never overwritten.
 *
 *   npm run db:seo-copy            fill empty fields
 *   npm run db:seo-copy -- --force overwrite everything with the file's copy
 */
import { eq } from 'drizzle-orm';
import { createDatabase } from '../src/db/client.ts';
import { categories, products } from '../src/db/schema.ts';
import { CATEGORY_COPY, PRODUCT_COPY } from './seo-copy.ts';

try { process.loadEnvFile('.env'); } catch { /* .env is optional */ }
const db = createDatabase();
const force = process.argv.includes('--force');
const pick = (current: string | null, next: string) => (force || !current ? next : current);

let categoriesUpdated = 0, productsUpdated = 0;
for (const [slug, copy] of Object.entries(CATEGORY_COPY)) {
  const [row] = await db.select().from(categories).where(eq(categories.slug, slug));
  if (!row) { console.warn(`skip: no category "${slug}"`); continue; }
  const values = { metaTitle: pick(row.metaTitle, copy.metaTitle), metaDescription: pick(row.metaDescription, copy.metaDescription), intro: pick(row.intro, copy.intro) };
  if (values.metaTitle !== row.metaTitle || values.metaDescription !== row.metaDescription || values.intro !== row.intro) {
    await db.update(categories).set({ ...values, updatedAt: new Date().toISOString() }).where(eq(categories.id, row.id));
    categoriesUpdated++;
  }
}
for (const [sku, copy] of Object.entries(PRODUCT_COPY)) {
  const [row] = await db.select().from(products).where(eq(products.sku, sku));
  if (!row) { console.warn(`skip: no product ${sku}`); continue; }
  const values = { metaTitle: pick(row.metaTitle, copy.metaTitle), metaDescription: pick(row.metaDescription, copy.metaDescription) };
  if (values.metaTitle !== row.metaTitle || values.metaDescription !== row.metaDescription) {
    await db.update(products).set({ ...values, updatedAt: new Date().toISOString() }).where(eq(products.id, row.id));
    productsUpdated++;
  }
}
console.log(`Search copy applied: ${categoriesUpdated} categories, ${productsUpdated} products updated${force ? ' (forced)' : ' (empty fields only)'}.`);
