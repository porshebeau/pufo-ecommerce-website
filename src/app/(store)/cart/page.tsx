import type { Metadata } from 'next';
import { CartView } from '@/components/cart/CartView';

export const metadata: Metadata = { title: 'Your cart', robots: { index: false, follow: true }, alternates: { canonical: '/cart' } };

export default function CartPage() {
  return (
    <div className="page-wrap">
      <header className="page-head">
        <p className="sec-eyebrow">Almost there</p>
        <h1>Your cart.</h1>
      </header>
      <CartView />
    </div>
  );
}
