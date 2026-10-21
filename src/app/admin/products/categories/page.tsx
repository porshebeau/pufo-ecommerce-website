import { asc } from 'drizzle-orm';
import Link from 'next/link';
import { getDb } from '@/db/client';
import { categories } from '@/db/schema';
import { requireStaff } from '@/lib/auth';

export const metadata = { title: 'Categories' };

export default async function CategoriesAdmin() {
  await requireStaff('products');
  const rows = await getDb().select().from(categories).orderBy(asc(categories.sortOrder));
  return (
    <>
      <header className="admin-head">
        <div><p className="sec-eyebrow">Catalogue</p><h1>Categories</h1></div>
        <Link href="/admin/products" className="btn-sm ghost">Back to products</Link>
      </header>
      <div className="table-wrap">
        <table className="table">
          <thead><tr><th>Category</th><th>Search title</th><th>About section</th><th /></tr></thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id}>
                <td><strong>{c.name}</strong><small>/shop/{c.slug}</small></td>
                <td>{c.metaTitle || <span className="field-hint">Default</span>}</td>
                <td>{c.intro ? `${c.intro.split(/\s+/).length} words` : <span className="field-hint">Empty</span>}</td>
                <td><Link href={`/admin/products/categories/${c.id}`}>Edit</Link></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
