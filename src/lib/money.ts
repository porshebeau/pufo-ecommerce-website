const inr = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

/** Money is stored in paise; ₹1 = 100 paise. */
export function formatINR(paise: number) {
  return inr.format(Math.round(paise) / 100);
}

export function rupeesToPaise(rupees: number) {
  return Math.round(rupees * 100);
}

export const FREE_SHIPPING_FROM = rupeesToPaise(999);
export const SHIPPING_FEE = rupeesToPaise(79);
export const COD_FEE = rupeesToPaise(50);

export function computeTotals(input: { subtotal: number; discountBps?: number; paymentMethod: 'razorpay' | 'cod' }) {
  const discount = Math.floor((input.subtotal * (input.discountBps ?? 0)) / 10_000);
  const afterDiscount = input.subtotal - discount;
  const shipping = afterDiscount >= FREE_SHIPPING_FROM || afterDiscount === 0 ? 0 : SHIPPING_FEE;
  const codFee = input.paymentMethod === 'cod' ? COD_FEE : 0;
  return { subtotal: input.subtotal, discount, shipping, codFee, total: afterDiscount + shipping + codFee };
}
