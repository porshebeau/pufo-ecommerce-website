import type { Metadata } from 'next';
import Link from 'next/link';
import { BubbleBuddy, MascotSays } from '@/components/Characters';
import { ProductCard } from '@/components/ProductCard';
import { listProducts } from '@/lib/catalog';

export const metadata: Metadata = { title: 'Search', robots: { index: false, follow: true } };

export default async function SearchPage({ searchParams }: PageProps<'/search'>) {
  const { q } = await searchParams;
  const query = typeof q === 'string' ? q.trim().slice(0, 60) : '';
  const needle = query.toLowerCase();
  const products = needle ? (await listProducts()).filter((p) => `${p.name} ${p.shortDescription} ${p.description} ${p.categoryName} ${p.pillar ?? ''}`.toLowerCase().includes(needle)) : [];
  return (
    <div className="page-wrap">
      <header className="page-head">
        <p className="sec-eyebrow">Search</p>
        <h1>{query ? `“${query}”` : 'Search PUFO.'}</h1>
      </header>
      <form role="search" action="/search" className="inline-form" style={{ marginBottom: 'var(--sp-4)' }}>
        <label htmlFor="q" className="visually-hidden">Search products</label>
        <input id="q" name="q" type="search" defaultValue={query} placeholder="Search robots, prints, gifts…" style={{ flex: 1, minWidth: 200, padding: '0.7rem 1rem', borderRadius: 'var(--r-pill)' }} autoFocus={!query} />
        <button type="submit" className="btn-sm">Search</button>
      </form>
      {query && (products.length ? (
        <div className="products">{products.map((product) => <ProductCard key={product.id} product={product} headingLevel={2} />)}</div>
      ) : (
        <div className="empty-state"><MascotSays mascot={<BubbleBuddy />}>hmm?</MascotSays><p className="pdp-lede">Nothing matched that — try “robot”, “planter” or “gift”.</p><Link className="btn-secondary" href="/shop">Browse everything</Link></div>
      ))}
    </div>
  );
}
