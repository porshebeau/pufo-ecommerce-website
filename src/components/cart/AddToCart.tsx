'use client';

import { useState } from 'react';
import { trackEcommerce } from '@/lib/analytics';
import { cart, type CartLine } from './cart-store';

type Props = { product: Omit<CartLine, 'qty'>; sku?: string; category?: string; disabled?: boolean; compact?: boolean; maxQty?: number };

export function AddToCart({ product, sku, category, disabled, compact, maxQty = 20 }: Props) {
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);

  function add() {
    cart.add(product, qty);
    trackEcommerce('add_to_cart', [{ item_id: sku ?? String(product.id), item_name: product.name, item_category: category, price: product.price / 100, quantity: qty }]);
    setAdded(true);
    window.setTimeout(() => setAdded(false), 2200);
  }

  if (compact) {
    return (
      <button type="button" className="btn-add" onClick={add} disabled={disabled} aria-label={`Add ${product.name} to cart`}>
        {disabled ? 'Resting' : added ? 'Added ✓' : 'Add'}
      </button>
    );
  }

  return (
    <div className="pdp-buy">
      <div className="qty" role="group" aria-label="Quantity">
        <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity" disabled={disabled}>−</button>
        <output aria-live="polite">{qty}</output>
        <button type="button" onClick={() => setQty((q) => Math.min(maxQty, q + 1))} aria-label="Increase quantity" disabled={disabled}>+</button>
      </div>
      <button type="button" className="btn-primary" onClick={add} disabled={disabled}>
        {disabled ? 'Resting for now' : added ? 'In your cart ✓' : 'Add to cart'}
      </button>
      <span role="status" className="visually-hidden">{added ? `${product.name} added to your cart` : ''}</span>
    </div>
  );
}
