'use client';

import Link from 'next/link';
import { useCart } from './cart-store';

export function CartButton() {
  const count = useCart().reduce((sum, line) => sum + line.qty, 0);
  return (
    <Link href="/cart" className="cart-toggle" aria-label={`Cart, ${count} ${count === 1 ? 'item' : 'items'}`}>
      <span aria-hidden="true">Cart</span>
      <span className="cart-count" aria-hidden="true">{count}</span>
    </Link>
  );
}
