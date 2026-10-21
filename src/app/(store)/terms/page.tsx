import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Terms of sale', description: 'Terms for buying from PUFO — orders, pricing, shipping, returns and affiliate programme.', alternates: { canonical: '/terms' } };

export default function TermsPage() {
  return (
    <div className="page-wrap">
      <article className="prose">
        <h1 className="sec-h">Terms of sale</h1>
        <p className="notice">Template — have this reviewed by counsel before launch.</p>
        <h2>Orders &amp; pricing</h2>
        <p>Prices are in Indian Rupees and include applicable taxes. An order is confirmed once payment succeeds, or immediately for cash on delivery. We may cancel and refund an order if an item becomes unavailable.</p>
        <h2>Shipping</h2>
        <p>We ship within India. Free shipping applies to orders over ₹999 after discounts; otherwise a flat ₹79 applies.</p>
        <h2>Returns</h2>
        <p>Unopened items may be returned within 7 days of delivery. Damaged items are replaced at no cost.</p>
        <h2>Affiliate programme</h2>
        <p>Affiliates earn the agreed commission on delivered, non-cancelled orders attributed to their link or code within 30 days. PUFO may pause an affiliate account for misuse.</p>
      </article>
    </div>
  );
}
