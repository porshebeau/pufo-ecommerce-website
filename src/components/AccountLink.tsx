'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';

type Me = { signedIn: boolean; staff?: boolean };

/** Resolved in the browser so storefront pages stay statically rendered (fast + cacheable for SEO). */
export function AccountLink({ className }: { className?: string }) {
  const [me, setMe] = useState<Me | null>(null);
  const pathname = usePathname();
  useEffect(() => {
    fetch('/api/me').then((r) => r.json()).then(setMe).catch(() => setMe({ signedIn: false }));
  }, [pathname]);
  const link = !me?.signedIn ? { href: '/login', label: 'Login' } : me.staff ? { href: '/admin', label: 'Admin' } : { href: '/account', label: 'Account' };
  return <Link className={className} href={link.href}>{link.label}</Link>;
}
