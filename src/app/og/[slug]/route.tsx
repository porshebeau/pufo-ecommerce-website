import { ImageResponse } from 'next/og';
import { getProductBySlug } from '@/lib/catalog';
import { formatINR } from '@/lib/money';
import { brandOgImage, ogSize } from '@/lib/og';

export const revalidate = 86400;

/** Stable, crawlable 1200×630 product image: /og/<slug> (used by Open Graph, JSON-LD and the image sitemap). */
export async function GET(_: Request, { params }: RouteContext<'/og/[slug]'>) {
  const product = await getProductBySlug((await params).slug);
  if (!product) return new Response('Not found', { status: 404 });
  const { element, fonts } = await brandOgImage({
    eyebrow: `${product.categoryName} · ${formatINR(product.price)}`,
    title: product.name,
    line: product.shortDescription,
    tone: product.tone
  });
  return new ImageResponse(element, { ...ogSize, fonts, headers: { 'Cache-Control': 'public, max-age=86400, s-maxage=86400' } });
}
