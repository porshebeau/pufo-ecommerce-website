'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Script from 'next/script';
import { useEffect, useState } from 'react';
import { trackEcommerce } from '@/lib/analytics';
import { formatINR } from '@/lib/money';
import { INDIAN_STATES } from '@/lib/validation';
import { cart, useCart } from '../cart/cart-store';
import { useQuote } from '../cart/useQuote';
import { Field } from '../forms/Field';

type RazorpayOptions = {
  key: string; order_id: string; amount: number; currency: string; name: string; description: string;
  prefill: { name: string; email: string; contact: string }; theme: { color: string };
  handler: (response: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) => void;
  modal: { ondismiss: () => void };
};
declare global {
  interface Window { Razorpay?: new (options: RazorpayOptions) => { open: () => void; on: (event: string, cb: () => void) => void } }
}

type Props = { razorpayEnabled: boolean; prefill: { name?: string; email?: string; phone?: string } };

export function CheckoutForm({ razorpayEnabled, prefill }: Props) {
  const router = useRouter();
  const lines = useCart();
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>(razorpayEnabled ? 'razorpay' : 'cod');
  const [code, setCode] = useState('');
  const [appliedCode, setAppliedCode] = useState('');
  const { quote } = useQuote(lines, { code: appliedCode, paymentMethod });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ tone: 'error' | 'info'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (lines.length) trackEcommerce('begin_checkout', lines.map((line) => ({ item_id: String(line.id), item_name: line.name, price: line.price / 100, quantity: line.qty })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!lines.length) {
    return (
      <div className="empty-state">
        <p className="pdp-lede">Your cart is waiting. Add something beautiful.</p>
        <Link className="btn-primary" href="/shop">Shop the collection</Link>
      </div>
    );
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const get = (key: string) => String(data.get(key) ?? '');
    const body = {
      items: lines.map((line) => ({ productId: line.id, qty: line.qty })),
      customer: { email: get('email'), name: get('name'), phone: get('phone'), addressLine1: get('addressLine1'), addressLine2: get('addressLine2') || undefined, city: get('city'), state: get('state'), postcode: get('postcode') },
      paymentMethod,
      code: appliedCode || undefined,
      giftNote: get('giftNote') || undefined
    };
    setBusy(true);
    trackEcommerce('add_payment_info', lines.map((line) => ({ item_id: String(line.id), item_name: line.name, price: line.price / 100, quantity: line.qty })), { payment_type: paymentMethod === 'cod' ? 'Cash on delivery' : 'Razorpay', coupon: appliedCode || undefined });
    setErrors({});
    setStatus({ tone: 'info', text: 'Placing your order…' });
    try {
      const response = await fetch('/api/checkout', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) {
        setErrors(Object.fromEntries(Object.entries(result.errors ?? {}).map(([key, value]) => [key.replace(/^customer\./, ''), value as string])));
        setStatus({ tone: 'error', text: result.error ?? 'Something went wrong. Please try again.' });
        setBusy(false);
        return;
      }
      if (!result.razorpay) {
        cart.clear();
        router.push(result.confirmationUrl);
        return;
      }
      if (!window.Razorpay) {
        setStatus({ tone: 'error', text: 'The payment window didn’t load. Check your connection and try again.' });
        setBusy(false);
        return;
      }
      const rzp = new window.Razorpay({
        key: result.razorpay.key,
        order_id: result.razorpay.orderId,
        amount: result.razorpay.amount,
        currency: result.razorpay.currency,
        name: 'PUFO',
        description: `Order ${result.orderNumber}`,
        prefill: result.razorpay.prefill,
        theme: { color: '#121014' },
        handler: async (payment) => {
          setStatus({ tone: 'info', text: 'Confirming your payment…' });
          const verify = await fetch('/api/payments/razorpay/verify', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payment) });
          if (verify.ok) {
            cart.clear();
            router.push(result.confirmationUrl);
          } else {
            setStatus({ tone: 'error', text: 'We couldn’t confirm that payment yet. If money left your account, it will be matched automatically — your order number is ' + result.orderNumber + '.' });
            setBusy(false);
          }
        },
        modal: {
          ondismiss: () => {
            setStatus({ tone: 'error', text: `Payment wasn’t completed. Your items are held for 45 minutes — try again whenever you’re ready.` });
            setBusy(false);
          }
        }
      });
      rzp.on('payment.failed', () => setStatus({ tone: 'error', text: 'That payment didn’t go through. You can try again or choose cash on delivery.' }));
      rzp.open();
    } catch {
      setStatus({ tone: 'error', text: 'We couldn’t reach PUFO just now. Please try again in a moment.' });
      setBusy(false);
    }
  }

  const invalidCode = quote?.code && !quote.code.valid;
  const blocked = quote?.lines.some((line) => !line.available || !line.enoughStock);

  return (
    <>
      {razorpayEnabled && <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="lazyOnload" />}
      <form className="two-col-layout" onSubmit={submit} noValidate>
        <div className="card-panel">
          <h2 className="sec-eyebrow">Contact</h2>
          <div className="form-row">
            <Field name="name" label="Full name" autoComplete="name" required defaultValue={prefill.name} errors={errors} />
            <Field name="email" label="Email" type="email" autoComplete="email" required defaultValue={prefill.email} errors={errors} />
          </div>
          <Field name="phone" label="Mobile" type="tel" inputMode="tel" autoComplete="tel" required defaultValue={prefill.phone} hint="For delivery updates only." errors={errors} />

          <h2 className="sec-eyebrow" style={{ marginTop: 'var(--sp-3)' }}>Delivery address</h2>
          <Field name="addressLine1" label="Address" autoComplete="address-line1" required errors={errors} />
          <Field name="addressLine2" label="Apartment, landmark" autoComplete="address-line2" optional errors={errors} />
          <div className="form-row">
            <Field name="city" label="City" autoComplete="address-level2" required errors={errors} />
            <Field name="postcode" label="PIN code" inputMode="numeric" autoComplete="postal-code" required errors={errors} />
          </div>
          <Field name="state" label="State" errors={errors}>
            <select name="state" required defaultValue="" autoComplete="address-level1">
              <option value="" disabled>Choose your state</option>
              {INDIAN_STATES.map((state) => <option key={state}>{state}</option>)}
            </select>
          </Field>
          <Field name="giftNote" label="Gift note" optional errors={errors} hint="We’ll handwrite it on a PUFO card.">
            <textarea name="giftNote" maxLength={300} placeholder="Welcome to the team, Asha!" />
          </Field>

          <h2 className="sec-eyebrow" style={{ marginTop: 'var(--sp-3)' }}>Payment</h2>
          <fieldset style={{ border: 0 }}>
            <legend className="visually-hidden">Payment method</legend>
            <label className="pay-option" aria-disabled={!razorpayEnabled}>
              <input type="radio" name="payment" value="razorpay" checked={paymentMethod === 'razorpay'} onChange={() => setPaymentMethod('razorpay')} disabled={!razorpayEnabled} />
              <span><strong>UPI, cards &amp; netbanking</strong><small>{razorpayEnabled ? 'Secure payment via Razorpay' : 'Online payment is being set up — available soon'}</small></span>
            </label>
            <label className="pay-option">
              <input type="radio" name="payment" value="cod" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
              <span><strong>Cash on delivery</strong><small>+ ₹50 handling</small></span>
            </label>
          </fieldset>
        </div>

        <aside className="card-panel-dark sticky" aria-label="Order summary">
          <h2 style={{ fontFamily: 'var(--ff-display)', fontWeight: 800, fontSize: 'var(--step-1)', marginBottom: 'var(--sp-2)' }}>Your order</h2>
          {lines.map((line) => (
            <div className="summary-line" key={line.id}><span>{line.name} × {line.qty}</span><span>{formatINR(line.price * line.qty)}</span></div>
          ))}
          <div style={{ margin: 'var(--sp-2) 0' }}>
            <label htmlFor="code" className="field-label" style={{ color: 'rgba(var(--paper-rgb),0.78)' }}>PUFO or affiliate code</label>
            <div className="inline-form" style={{ marginTop: 6 }}>
              <input id="code" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={20} style={{ flex: 1, minWidth: 0 }} aria-describedby="code-status" />
              <button type="button" className="btn-sm" style={{ background: 'var(--paper)', color: 'var(--ink)' }} onClick={() => setAppliedCode(code.trim())}>Apply</button>
            </div>
            <p id="code-status" role="status" style={{ fontSize: '0.8rem', marginTop: 4, color: 'rgba(var(--paper-rgb),0.78)' }}>
              {quote?.code?.valid ? `${quote.code.value} applied — ${quote.code.discountBps / 100}% off.` : invalidCode ? 'That code isn’t active.' : ''}
            </p>
          </div>
          {quote && (
            <>
              <div className="summary-line"><span>Subtotal</span><span>{formatINR(quote.totals.subtotal)}</span></div>
              {quote.totals.discount > 0 && <div className="summary-line"><span>Discount</span><span>−{formatINR(quote.totals.discount)}</span></div>}
              <div className="summary-line"><span>Shipping</span><span>{quote.totals.shipping ? formatINR(quote.totals.shipping) : 'Free'}</span></div>
              {quote.totals.codFee > 0 && <div className="summary-line"><span>COD handling</span><span>{formatINR(quote.totals.codFee)}</span></div>}
              <div className="summary-line total"><span>Total</span><span>{formatINR(quote.totals.total)}</span></div>
            </>
          )}
          {blocked && <p className="form-status" style={{ color: 'var(--coral)' }}>Some items changed — <Link href="/cart" style={{ textDecoration: 'underline' }}>update your cart</Link>.</p>}
          <button type="submit" className="btn-primary btn-block" style={{ background: 'var(--paper)', color: 'var(--ink)', marginTop: 'var(--sp-3)' }} disabled={busy || !quote || blocked || Boolean(invalidCode)}>
            {paymentMethod === 'cod' ? 'Place order' : 'Pay securely'}
          </button>
          <p role="status" aria-live="polite" className="form-status" style={{ color: status?.tone === 'error' ? 'var(--coral)' : 'rgba(var(--paper-rgb),0.75)' }}>{status?.text}</p>
          <p style={{ marginTop: 'var(--sp-3)', fontSize: '0.8rem', color: 'rgba(var(--paper-rgb),0.78)' }}>Joy, given shape. <span style={{ fontFamily: 'var(--ff-voice)', fontSize: '1.2rem' }}>Xo</span></p>
        </aside>
      </form>
    </>
  );
}
