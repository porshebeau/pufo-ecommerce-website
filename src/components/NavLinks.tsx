'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

type Item = { href: string; label: string };

export function NavLinks({ items, categories }: { items: Item[]; categories: Item[] }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <div className="nav-links">
      {items.map((item) =>
        item.href === '/shop' ? (
          // Opens on hover and on keyboard focus; "Shop all" itself still goes to /shop.
          <div key={item.href} className="nav-dropdown">
            <Link href={item.href} aria-current={isActive(item.href) ? 'page' : undefined} className="nav-dropdown-trigger">
              {item.label}
            </Link>
            <div className="nav-menu">
              <ul className="nav-menu-inner" aria-label="Shop by category">
                {categories.map((category) => (
                  <li key={category.href}>
                    <Link href={category.href} aria-current={pathname === category.href ? 'page' : undefined}>{category.label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <Link key={item.href} href={item.href} aria-current={isActive(item.href) ? 'page' : undefined}>
            {item.label}
          </Link>
        )
      )}
    </div>
  );
}
