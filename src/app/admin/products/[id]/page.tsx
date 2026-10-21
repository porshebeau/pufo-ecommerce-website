import { asc, eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { ProductForm } from '@/components/admin/ProductForm';
import { getDb } from '@/db/client';
import { categories, products, TONES } from '@/db/schema';
import { requireStaff } from '@/lib/auth';

export const metadata = { title: 'Edit product' };

export default async function EditProduct({ params, searchParams }: PageProps<'/admin/products/[id]'>) {
  await requireStaff('products');
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  const db = getDb();
  const [product] = await db.select().from(products).where(eq(products.id, Number(id)));
  if (!product) notFound();
  const cats = await db.select({ id: categories.id, name: categories.name }).from(categories).orderBy(asc(categories.sortOrder));
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">{product.sku}</p><h1>{product.name}</h1></div></header>
      <ProductForm product={product} categories={cats} tones={TONES} saved={saved === '1'} />
    </>
  );
}
