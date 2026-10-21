import Link from 'next/link';
import { asc, desc, eq } from 'drizzle-orm';
import { adjustStock } from '@/app/actions/admin';
import { ActionForm } from '@/components/admin/ActionForm';
import { getDb } from '@/db/client';
import { inventoryMovements, products, users } from '@/db/schema';
import { requireStaff } from '@/lib/auth';
import { formatINR } from '@/lib/money';

export const metadata = { title: 'Inventory' };

export default async function InventoryAdmin({ searchParams }: PageProps<'/admin/inventory'>) {
  await requireStaff('inventory');
  const showArchived = (await searchParams).archived === '1';
  const db = getDb();
  const [all, moves] = await Promise.all([
    db.select().from(products).orderBy(asc(products.stock), asc(products.name)),
    db.select({ m: inventoryMovements, product: products.name, by: users.name }).from(inventoryMovements)
      .innerJoin(products, eq(products.id, inventoryMovements.productId)).leftJoin(users, eq(users.id, inventoryMovements.userId))
      .orderBy(desc(inventoryMovements.id)).limit(25)
  ]);
  // Archived products aren't for sale (the pre-pivot range now ships inside the gift boxes), so they stay out of the list and the value.
  const archivedCount = all.filter((p) => p.status === 'archived').length;
  const items = showArchived ? all : all.filter((p) => p.status !== 'archived');
  const stockValue = all.filter((p) => p.status !== 'archived').reduce((sum, p) => sum + p.price * Math.max(p.stock, 0), 0);
  return (
    <>
      <header className="admin-head">
        <div><p className="sec-eyebrow">Stock on hand · retail value {formatINR(stockValue)}</p><h1>Inventory</h1></div>
        {archivedCount > 0 && <Link href={showArchived ? '/admin/inventory' : '/admin/inventory?archived=1'} className="btn-sm ghost">{showArchived ? 'Hide archived' : `Show archived (${archivedCount})`}</Link>}
      </header>
      <div className="admin-2col">
        <section className="panel">
          <h2>Adjust stock</h2>
          <div className="table-wrap">
            <table className="table">
              <thead><tr><th>Product</th><th className="num">In stock</th><th>Adjust</th></tr></thead>
              <tbody>
                {items.map((p) => (
                  <tr key={p.id}>
                    <td>{p.name}<small>{p.sku}{p.status !== 'active' ? ` · ${p.status}` : ''}</small></td>
                    <td className="num">{p.stock <= p.lowStockThreshold ? <span className="pill pill-low">{p.stock}</span> : p.stock}</td>
                    <td>
                      <ActionForm action={adjustStock}>
                        <input type="hidden" name="productId" value={p.id} />
                        <label className="visually-hidden" htmlFor={`d-${p.id}`}>Change for {p.name}</label>
                        <input id={`d-${p.id}`} name="delta" type="number" step="1" placeholder="+10" required />
                        <label className="visually-hidden" htmlFor={`r-${p.id}`}>Reason</label>
                        <select id={`r-${p.id}`} name="reason" defaultValue="restock">
                          <option value="restock">Restock</option><option value="return">Return</option><option value="damaged">Damaged</option><option value="adjustment">Count fix</option>
                        </select>
                        <input name="note" placeholder="Note" maxLength={200} style={{ width: 120 }} aria-label="Note" />
                        <button className="btn-sm" type="submit">Save</button>
                      </ActionForm>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="field-hint" style={{ marginTop: 8 }}>Use a negative number to remove stock (e.g. −2 damaged). Sales and cancellations are recorded automatically.</p>
        </section>
        <section className="panel">
          <h2>Recent movements</h2>
          <ul style={{ display: 'grid', gap: 10 }}>
            {moves.map(({ m, product, by }) => (
              <li key={m.id} style={{ fontSize: '0.85rem' }}>
                <strong style={{ color: m.delta < 0 ? 'var(--error)' : 'inherit' }}>{m.delta > 0 ? `+${m.delta}` : m.delta}</strong> {product}
                <small className="field-hint" style={{ display: 'block' }}>{m.reason}{m.note ? ` · ${m.note}` : ''} · now {m.stockAfter}{by ? ` · ${by}` : ''} · {new Date(m.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' })}</small>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
