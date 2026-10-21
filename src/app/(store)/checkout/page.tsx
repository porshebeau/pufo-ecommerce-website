import type { Metadata } from 'next';
import { CheckoutForm } from '@/components/checkout/CheckoutForm';
import { getCurrentUser } from '@/lib/auth';
import { razorpayConfigured } from '@/lib/razorpay';

export const metadata: Metadata = { title: 'Checkout', robots: { index: false, follow: false } };

export default async function CheckoutPage() {
  const user = await getCurrentUser();
  return (
    <div className="page-wrap">
      <header className="page-head">
        <p className="sec-eyebrow">Secure checkout</p>
        <h1>Nearly yours.</h1>
      </header>
      <CheckoutForm razorpayEnabled={razorpayConfigured()} prefill={{ name: user?.name, email: user?.email, phone: user?.phone ?? undefined }} />
    </div>
  );
}
