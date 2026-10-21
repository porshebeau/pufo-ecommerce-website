'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const LABELS: Record<string, [string, string]> = {
  dashboard: ['/admin', 'Dashboard'],
  products: ['/admin/products', 'Products'],
  inventory: ['/admin/inventory', 'Inventory'],
  orders: ['/admin/orders', 'Orders'],
  customers: ['/admin/customers', 'Customers'],
  affiliates: ['/admin/affiliates', 'Affiliates'],
  team: ['/admin/team', 'Team']
};

export function AdminNav({ modules, counts }: { modules: string[]; counts: Record<string, number> }) {
  const pathname = usePathname();
  return (
    <nav className="admin-nav" aria-label="Admin">
      {modules.map((module) => {
        const [href, label] = LABELS[module];
        const active = href === '/admin' ? pathname === '/admin' : pathname.startsWith(href);
        return (
          <Link key={module} href={href} aria-current={active ? 'page' : undefined}>
            <span>{label}</span>
            {counts[module] ? <span className="count" aria-label={`${counts[module]} need attention`}>{counts[module]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
