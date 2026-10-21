import { and, asc, desc, eq, ne } from 'drizzle-orm';
import { cache } from 'react';
import { getDb } from '@/db/client';
import { categories, products } from '@/db/schema';

const productFields = {
  id: products.id,
  sku: products.sku,
  slug: products.slug,
  name: products.name,
  shortDescription: products.shortDescription,
  description: products.description,
  materials: products.materials,
  size: products.size,
  price: products.price,
  compareAtPrice: products.compareAtPrice,
  stock: products.stock,
  tone: products.tone,
  pillar: products.pillar,
  madeByHer: products.madeByHer,
  badge: products.badge,
  imageUrl: products.imageUrl,
  imageAlt: products.imageAlt,
  metaTitle: products.metaTitle,
  metaDescription: products.metaDescription,
  updatedAt: products.updatedAt,
  categoryId: products.categoryId,
  categorySlug: categories.slug,
  categoryName: categories.name
};

export type CatalogProduct = Awaited<ReturnType<typeof listProducts>>[number];

export const listCategories = cache(async () => getDb().select().from(categories).orderBy(asc(categories.sortOrder)));

export const getCategory = cache(async (slug: string) => {
  const [category] = await getDb().select().from(categories).where(eq(categories.slug, slug));
  return category ?? null;
});

export const listProducts = cache(async (categorySlug?: string) => {
  const conditions = [eq(products.status, 'active')];
  if (categorySlug) conditions.push(eq(categories.slug, categorySlug));
  return getDb()
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(...conditions))
    .orderBy(asc(categories.sortOrder), desc(products.featured), asc(products.name));
});

export const listFeatured = cache(async (limit = 4) =>
  getDb()
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.status, 'active'), eq(products.featured, true)))
    .orderBy(asc(categories.sortOrder))
    .limit(limit)
);

export const getProductBySlug = cache(async (slug: string) => {
  const [product] = await getDb()
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.slug, slug), eq(products.status, 'active')));
  return product ?? null;
});

export const listRelated = cache(async (product: { id: number; categoryId: number }, limit = 3) =>
  getDb()
    .select(productFields)
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .where(and(eq(products.status, 'active'), eq(products.categoryId, product.categoryId), ne(products.id, product.id)))
    .limit(limit)
);

export function availability(stock: number) {
  if (stock <= 0) return { label: 'Resting for now — back soon', inStock: false } as const;
  if (stock <= 5) return { label: `Only ${stock} left`, inStock: true } as const;
  return { label: 'In stock · ships in 2–3 days', inStock: true } as const;
}
