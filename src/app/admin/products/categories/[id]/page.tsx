import { eq } from 'drizzle-orm';
import { notFound } from 'next/navigation';
import { CategoryForm } from '@/components/admin/CategoryForm';
import { getDb } from '@/db/client';
import { categories } from '@/db/schema';
import { requireStaff } from '@/lib/auth';

export const metadata = { title: 'Edit category' };

export default async function EditCategory({ params }: PageProps<'/admin/products/categories/[id]'>) {
  await requireStaff('products');
  const [category] = await getDb().select().from(categories).where(eq(categories.id, Number((await params).id)));
  if (!category) notFound();
  return (
    <>
      <header className="admin-head"><div><p className="sec-eyebrow">Category</p><h1>{category.name}</h1></div></header>
      <CategoryForm category={category} />
    </>
  );
}
