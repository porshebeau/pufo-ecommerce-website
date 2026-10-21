import Image from 'next/image';
import Link from 'next/link';
import { listCategories } from '@/lib/catalog';
import { AccountLink } from './AccountLink';
import { CartButton } from './cart/CartButton';
import { NavLinks } from './NavLinks';

export const NAV = [
  { href: '/', label: 'Home' },
  { href: '/shop', label: 'Shop all' },
  { href: '/our-story', label: 'Our story' },
  { href: '/earn', label: 'Earn with PUFO' }
];

export async function SiteHeader() {
  // Every category, in admin sort order, for the "Shop all" dropdown and the phone menu.
  const categories = (await listCategories()).map(({ slug, name }) => ({ href: `/shop/${slug}`, label: name }));
  return (
    <nav className="site-header" aria-label="Main">
      <div className="nav-logo">
        <Link href="/" aria-label="PUFO home">
          <Image src="/brand/pufo-logo.svg" alt="PUFO" width={1411} height={204} loading="eager" unoptimized />
        </Link>
      </div>
      <NavLinks items={NAV} categories={categories} />
      <div className="nav-right">
        <CartButton />
        <AccountLink className="nav-btn" />
        <details className="mobile-nav">
          <summary>Menu</summary>
          <div className="mobile-nav-panel">
            {NAV.map((item) => (
              <div key={item.href}>
                <Link href={item.href}>{item.label}</Link>
                {item.href === '/shop' && (
                  <div className="mobile-nav-sub">
                    {categories.map((category) => <Link key={category.href} href={category.href}>{category.label}</Link>)}
                  </div>
                )}
              </div>
            ))}
            <AccountLink />
          </div>
        </details>
      </div>
    </nav>
  );
}
