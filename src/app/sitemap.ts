import type { MetadataRoute } from 'next';
import { listCategories, listProducts } from '@/lib/catalog';
import { absoluteUrl } from '@/lib/site';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, categories] = await Promise.all([listProducts(), listCategories()]);
  const latest = products.reduce((max, p) => (p.updatedAt > max ? p.updatedAt : max), '2026-01-01T00:00:00Z');
  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: latest, changeFrequency: 'weekly', priority: 1 },
    { url: absoluteUrl('/shop'), lastModified: latest, changeFrequency: 'daily', priority: 0.9 },
    { url: absoluteUrl('/our-story'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/earn'), changeFrequency: 'monthly', priority: 0.5 },
    { url: absoluteUrl('/help'), changeFrequency: 'monthly', priority: 0.4 },
    { url: absoluteUrl('/privacy'), changeFrequency: 'yearly', priority: 0.1 },
    { url: absoluteUrl('/terms'), changeFrequency: 'yearly', priority: 0.1 }
  ];
  return [
    ...staticPages,
    ...categories.map((category) => ({ url: absoluteUrl(`/shop/${category.slug}`), lastModified: category.updatedAt, changeFrequency: 'weekly' as const, priority: 0.8 })),
    ...products.map((product) => ({
      url: absoluteUrl(`/products/${product.slug}`),
      lastModified: product.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
      images: [product.imageUrl ? absoluteUrl(product.imageUrl) : absoluteUrl(`/og/${product.slug}`)]
    }))
  ];
}
