'use client';

import { useEffect, useState } from 'react';
import type { CartLine } from './cart-store';

export type Quote = {
  lines: ({ productId: number; qty: number; available: false } | { productId: number; available: true; name: string; slug: string; tone: string; unitPrice: number; qty: number; stock: number; lineTotal: number; enoughStock: boolean })[];
  code: { value: string; valid: boolean; discountBps: number } | null;
  totals: { subtotal: number; discount: number; shipping: number; codFee: number; total: number };
};

/** Fetches live prices, stock and totals for the cart from the server. */
export function useQuote(lines: CartLine[], options: { code?: string; paymentMethod?: 'razorpay' | 'cod' } = {}) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const [error, setError] = useState(false);
  const key = JSON.stringify([lines.map((line) => [line.id, line.qty]), options.code ?? '', options.paymentMethod ?? 'razorpay']);

  useEffect(() => {
    const controller = new AbortController();
    const [items, code, paymentMethod] = JSON.parse(key) as [[number, number][], string, 'razorpay' | 'cod'];
    fetch('/api/cart/quote', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: items.map(([productId, qty]) => ({ productId, qty })), code: code || undefined, paymentMethod }),
      signal: controller.signal
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('quote failed'))))
      .then((data: Quote) => { setQuote(data); setError(false); })
      .catch((err) => { if (err.name !== 'AbortError') setError(true); });
    return () => controller.abort();
  }, [key]);

  return { quote, error };
}
