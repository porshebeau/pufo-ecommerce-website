import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BubbleBuddy, MascotSays, RoboBuddy } from '@/components/Characters';
import { ProductCard } from '@/components/ProductCard';
import { listCategories, listProducts } from '@/lib/catalog';
import { itemListJsonLd, jsonLdScript } from '@/lib/jsonld';

export const metadata: Metadata = {
  title: 'Shop all 3D-printed robots & desk gifts',
  description: 'Shop every PUFO product: cute 3D-printed robots, planters, pen pots, keychains and corporate gift boxes. Free shipping in India over ₹999.',
  alternates: { canonical: '/shop' }
};

export const revalidate = 300;

export default async function ShopPage() {
  const query = '';
  const [all, categories] = await Promise.all([listProducts(), listCategories()]);
  const products = query ? all.filter((p) => `${p.name} ${p.shortDescription} ${p.categoryName} ${p.pillar ?? ''}`.toLowerCase().includes(query)) : all;
  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Shop', path: '/shop' }]} />
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(itemListJsonLd('All PUFO products', products))} />
      <header className="page-head has-mascot">
        <RoboBuddy className="head-mascot" />
        <p className="sec-eyebrow">The whole collection</p>
        <h1>{query ? `Results for “${query}”` : 'Shop all.'}</h1>
        <p className="sec-sub" style={{ marginBottom: 0 }}>3D printed in small batches in India. Free shipping over ₹999.</p>
      </header>
      <form role="search" action="/search" className="inline-form" style={{ marginBottom: 'var(--sp-3)' }}>
        <label htmlFor="shop-search" className="visually-hidden">Search products</label>
        <input id="shop-search" name="q" type="search" defaultValue={query} placeholder="Search robots, prints, gifts…" style={{ flex: 1, minWidth: 200, padding: '0.7rem 1rem', borderRadius: 'var(--r-pill)' }} />
        <button type="submit" className="btn-sm">Search</button>
      </form>
      <nav className="chips" aria-label="Product categories">
        <Link className="chip" href="/shop" aria-current={query ? undefined : 'page'}>All</Link>
        {categories.map((category) => <Link className="chip" key={category.slug} href={`/shop/${category.slug}`}>{category.name}</Link>)}
      </nav>
      {products.length ? (
        <div className="products">{products.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 3} headingLevel={2} />)}</div>
      ) : (
        <div className="empty-state">
          <MascotSays mascot={<BubbleBuddy />}>hmm?</MascotSays>
          <p className="sec-sub" style={{ margin: '0 auto' }}>Nothing matched that — try “robot”, “planter” or “gift”.</p>
          <div className="creative-xo">Xo</div>
        </div>
      )}
    </div>
  );
}
