'use client';

import Link from 'next/link';
import { Droplet, MascotSays } from '../Characters';
import { formatINR, FREE_SHIPPING_FROM } from '@/lib/money';
import { ProductArt } from '../ProductArt';
import { cart, useCart } from './cart-store';
import { useQuote } from './useQuote';

export function CartView() {
  const lines = useCart();
  const { quote, error } = useQuote(lines);

  if (!lines.length) {
    return (
      <div className="empty-state">
        <MascotSays mascot={<Droplet />} bubble="var(--pink)">psst… it&apos;s empty</MascotSays>
        <p className="pdp-lede">Your cart is waiting. Add something beautiful.</p>
        <Link className="btn-primary" href="/shop">Shop the collection</Link>
        <div className="creative-xo">Xo</div>
      </div>
    );
  }

  const blocked = quote?.lines.some((line) => !line.available || !line.enoughStock);
  const remaining = quote ? FREE_SHIPPING_FROM - (quote.totals.subtotal - quote.totals.discount) : 0;

  return (
    <div className="two-col-layout">
      <section aria-label="Items in your cart">
        {lines.map((line) => {
          const live = quote?.lines.find((item) => item.productId === line.id);
          const price = live && live.available ? live.unitPrice : line.price;
          return (
            <div className="line-item" key={line.id}>
              <ProductArt name={line.name} tone={line.tone} />
              <div>
                <Link href={`/products/${line.slug}`} className="line-item-name">{line.name}</Link>
                <div style={{ fontSize: 'var(--step--1)', color: 'rgba(var(--ink-rgb),0.72)' }}>{formatINR(price)} each</div>
                {live && !live.available && <div className="field-error">No longer available — please remove it.</div>}
                {live && live.available && !live.enoughStock && <div className="field-error">Only {live.stock} left — please lower the quantity.</div>}
                <div className="inline-form" style={{ marginTop: 6 }}>
                  <div className="qty" role="group" aria-label={`Quantity of ${line.name}`}>
                    <button type="button" onClick={() => cart.setQty(line.id, line.qty - 1)} aria-label="Decrease quantity">−</button>
                    <span>{line.qty}</span>
                    <button type="button" onClick={() => cart.setQty(line.id, line.qty + 1)} aria-label="Increase quantity">+</button>
                  </div>
                  <button type="button" className="link-button" onClick={() => cart.remove(line.id)}>Remove</button>
                </div>
              </div>
              <strong>{formatINR(price * line.qty)}</strong>
            </div>
          );
        })}
      </section>
      <aside className="card-panel sticky" aria-label="Order summary">
        <h2 style={{ fontFamily: 'var(--ff-display)', fontWeight: 800, fontSize: 'var(--step-1)', marginBottom: 'var(--sp-2)' }}>Summary</h2>
        {error && <p className="form-status error">We couldn’t refresh prices. Check your connection.</p>}
        {quote ? (
          <>
            <div className="summary-line"><span>Subtotal</span><span>{formatINR(quote.totals.subtotal)}</span></div>
            <div className="summary-line"><span>Shipping</span><span>{quote.totals.shipping ? formatINR(quote.totals.shipping) : 'Free'}</span></div>
            <div className="summary-line total"><span>Total</span><span>{formatINR(quote.totals.total)}</span></div>
            {remaining > 0 && <p className="field-hint" style={{ margin: 'var(--sp-1) 0' }}>Add {formatINR(remaining)} more for free shipping.</p>}
            <p className="field-hint" style={{ marginBottom: 'var(--sp-2)' }}>Have a PUFO code? Add it at checkout.</p>
            {blocked ? (
              <button className="btn-primary btn-block" disabled>Update your cart to continue</button>
            ) : (
              <Link className="btn-primary btn-block" href="/checkout">Checkout</Link>
            )}
          </>
        ) : (
          <p className="field-hint">Checking prices…</p>
        )}
      </aside>
    </div>
  );
}
