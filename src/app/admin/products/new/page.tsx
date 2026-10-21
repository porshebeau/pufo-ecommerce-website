import { asc } from 'drizzle-orm';
import { ProductForm } from '@/components/admin/ProductForm';
import { getDb } from '@/db/client';
import { categories, TONES } from '@/db/schema';
import { requireStaff } from '@/lib/auth';

export const metadata = { title: 'New product' };

export default async function NewProduct() {
  await requireStaff('products');
  const cats = await getDb().select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">Catalogue</p><h1>New product</h1></div></header>
      <ProductForm categories={cats} tones={TONES} />
    </>
  );
}
