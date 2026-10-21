import Link from 'next/link';
import { asc, eq } from 'drizzle-orm';
import { getDb } from '@/db/client';
import { categories, products } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';

export const metadata = { title: 'Products' };

export default async function ProductsAdmin({ searchParams }: PageProps<'/admin/products'>) {
  await requireStaff('products');
  const showArchived = (await searchParams).archived === '1';
  const all = await getDb()
    .select({ p: products, category: categories.name })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .orderBy(asc(categories.sortOrder), asc(products.name));
  // Archived rows (the pre-pivot range lives here) stay out of the way unless asked for.
  const archivedCount = all.filter(({ p }) => p.status === 'archived').length;
  const rows = showArchived ? all : all.filter(({ p }) => p.status !== 'archived');
  return (
    <>
      <header className="admin-head">
        <div><p className="sec-eyebrow">Catalogue</p><h1>Products</h1></div>
        <div className="inline-form">
          {archivedCount > 0 && <Link href={showArchived ? '/admin/products' : '/admin/products?archived=1'} className="btn-sm ghost">{showArchived ? 'Hide archived' : `Show archived (${archivedCount})`}</Link>}
          <Link href="/admin/products/categories" className="btn-sm ghost">Categories</Link>
          <Link href="/admin/products/new" className="btn-primary">Add product</Link>
        </div>
      </header>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Product</th><th>Category</th><th>Status</th><th className="num">Price</th><th className="num">Stock</th><th>SEO</th></tr></thead>
          <tbody>
            {rows.map(({ p, category }) => (
              <tr key={p.id}>
                <td><Link href={`/admin/products/${p.id}`}>{p.name}</Link><small>{p.sku} · /products/{p.slug}</small></td>
                <td>{category}</td>
                <td><span className={`pill pill-${p.status}`}>{p.status}</span>{p.featured && <small>Featured</small>}</td>
                <td className="num">{formatINR(p.price)}</td>
                <td className="num">{p.stock <= p.lowStockThreshold ? <span className="pill pill-low">{p.stock}</span> : p.stock}</td>
                <td>{p.metaDescription ? '✓ Custom' : <small>Auto from description</small>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
