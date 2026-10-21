import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Starry } from '@/components/Characters';
import { ProductArt } from '@/components/ProductArt';
import { ProductCard } from '@/components/ProductCard';
import { AddToCart } from '@/components/cart/AddToCart';
import { TrackEvent } from '@/components/analytics/TrackEvent';
import { availability, getProductBySlug, listProducts, listRelated } from '@/lib/catalog';
import { jsonLdScript, productJsonLd } from '@/lib/jsonld';
import { formatINR } from '@/lib/money';
import { site } from '@/lib/site';

export const revalidate = 300;

export async function generateStaticParams() {
  return (await listProducts()).map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({ params }: PageProps<'/products/[slug]'>): Promise<Metadata> {
  const product = await getProductBySlug((await params).slug);
  if (!product) return { title: 'Product not found', robots: { index: false } };
  const title = product.metaTitle || `${product.name} — ${product.categoryName}`;
  const description = product.metaDescription || `${product.shortDescription} ${formatINR(product.price)} · 3D printed in India by PUFO.`;
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: { type: 'website', title: `${title} · PUFO`, description, url: `/products/${product.slug}`, images: [product.imageUrl ? { url: product.imageUrl, alt: product.imageAlt || product.name } : { url: `/og/${product.slug}`, width: 1200, height: 630, alt: `${product.name} by PUFO` }] },
    twitter: { card: 'summary_large_image', title: `${title} · PUFO`, description, images: [product.imageUrl ?? `/og/${product.slug}`] },
    other: { 'product:price:amount': (product.price / 100).toFixed(2), 'product:price:currency': 'INR' }
  };
}

export default async function ProductPage({ params }: PageProps<'/products/[slug]'>) {
  const product = await getProductBySlug((await params).slug);
  if (!product) notFound();
  const related = await listRelated(product);
  const stock = availability(product.stock);
  return (
    <div className="page-wrap">
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(productJsonLd(product))} />
      <TrackEvent event="view_item" items={[{ item_id: product.sku, item_name: product.name, item_category: product.categoryName, price: product.price / 100, quantity: 1 }]} />
      <Breadcrumbs items={[
        { name: 'Home', path: '/' },
        { name: 'Shop', path: '/shop' },
        { name: product.categoryName, path: `/shop/${product.categorySlug}` },
        { name: product.name, path: `/products/${product.slug}` }
      ]} />
      <article className="pdp">
        <ProductArt name={product.name} tone={product.tone} imageUrl={product.imageUrl} imageAlt={product.imageAlt} size="lg" priority />
        <div className="pdp-info">
          <p className="product-tag">{product.categoryName}{product.pillar ? ` · ${product.pillar}` : ''}{product.size ? ` · ${product.size}` : ''}</p>
          <h1>{product.name}</h1>
          <p className="pdp-lede">{product.shortDescription}</p>
          {product.madeByHer && <p className="made-by-her-note made-by-her-note-lg"><strong>{site.madeByHer.title}.</strong> {site.madeByHer.note}</p>}
          <p className="pdp-price">
            {formatINR(product.price)}
            {product.compareAtPrice && product.compareAtPrice > product.price ? <s className="compare-price">{formatINR(product.compareAtPrice)}</s> : null}
          </p>
          <p className="pdp-stock">{stock.label} · Inclusive of taxes</p>
          <AddToCart product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, tone: product.tone }} sku={product.sku} category={product.categoryName} disabled={!stock.inStock} maxQty={Math.min(20, Math.max(product.stock, 1))} />
          <div className="pdp-details">
            <details open>
              <summary>About this one</summary>
              <p>{product.description}</p>
            </details>
            {product.materials && (
              <details>
                <summary>{product.categorySlug === 'corporate-gifting' ? 'What’s in the box' : 'Materials'}</summary>
                <p>{product.materials}</p>
              </details>
            )}
            {product.categorySlug !== 'corporate-gifting' && (
              <details>
                <summary>Care</summary>
                <p>Wipe clean with a dry cloth and keep away from water. PLA softens in heat, so keep it out of hot cars and direct afternoon sun.</p>
              </details>
            )}
            <details>
              <summary>Shipping &amp; returns</summary>
              <p>Finished by hand and dispatched in 1–2 days, delivered across India in 2–6 days. Free shipping over ₹999, otherwise ₹79. Unopened items can be returned within 7 days.</p>
            </details>
          </div>
          {/* The promise is about printing, so the handmade gift boxes leave it out. */}
          {product.categorySlug !== 'corporate-gifting' && (
            <div className="pdp-promise">
              <Starry color="var(--pink)" className="pdp-promise-star" />
              <p style={{ fontFamily: 'var(--ff-editorial)', fontStyle: 'italic', fontWeight: 300 }}>“{site.promise}”</p>
              <span className="creative-xo" aria-hidden="true">Xo</span>
            </div>
          )}
        </div>
      </article>
      {related.length > 0 && (
        <section className="sec" aria-labelledby="related-title">
          <h2 id="related-title" className="sec-h" style={{ fontSize: 'var(--step-3)' }}>You might also love</h2>
          <div className="products">{related.map((item) => <ProductCard key={item.id} product={item} />)}</div>
        </section>
      )}
    </div>
  );
}
