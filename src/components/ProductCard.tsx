import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import { formatINR } from '@/lib/money';
import { site } from '@/lib/site';
import { ProductArt } from './ProductArt';
import { AddToCart } from './cart/AddToCart';

export function ProductCard({ product, priority, headingLevel = 3 }: { product: CatalogProduct; priority?: boolean; headingLevel?: 2 | 3 }) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const soldOut = product.stock <= 0;
  return (
    <article className="product-card">
      <Link href={`/products/${product.slug}`} className="product-card-link" aria-label={`${product.name} — ${formatINR(product.price)}`}>
        <div style={{ position: 'relative' }}>
          <ProductArt name={product.name} tone={product.tone} imageUrl={product.imageUrl} imageAlt={product.imageAlt} priority={priority} />
          {(soldOut || product.badge) && <span className="product-badge">{soldOut ? 'Resting' : product.badge}</span>}
        </div>
      </Link>
      <div className="product-body">
        <span className="product-tag">
          {product.categoryName}
          {product.pillar ? ` · ${product.pillar}` : ''}
        </span>
        <Heading className="product-name">
          <Link href={`/products/${product.slug}`} className="product-card-link">
            {product.name}
          </Link>
        </Heading>
        <p className="product-desc">{product.shortDescription}</p>
        {product.madeByHer && <p className="made-by-her-note"><strong>{site.madeByHer.title}.</strong> {site.madeByHer.note}</p>}
        <div className="product-foot">
          <span className="product-price">
            {formatINR(product.price)}
            {product.compareAtPrice && product.compareAtPrice > product.price ? <s className="compare-price">{formatINR(product.compareAtPrice)}</s> : null}
          </span>
          <AddToCart product={{ id: product.id, slug: product.slug, name: product.name, price: product.price, tone: product.tone }} sku={product.sku} category={product.categoryName} disabled={soldOut} compact />
        </div>
      </div>
    </article>
  );
}
