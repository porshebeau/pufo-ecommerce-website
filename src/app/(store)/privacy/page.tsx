import type { Metadata } from 'next';
import { site } from '@/lib/site';

export const metadata: Metadata = { title: 'Privacy policy', description: 'How PUFO collects, uses and protects your personal information.', alternates: { canonical: '/privacy' } };

export default function PrivacyPage() {
  return (
    <div className="page-wrap">
      <article className="prose">
        <h1 className="sec-h">Privacy policy</h1>
        <p className="notice">Template — have this reviewed for compliance with India’s Digital Personal Data Protection Act, 2023 before launch.</p>
        <h2>What we collect</h2>
        <p>Your name, email, phone and delivery address when you order; your email if you join our newsletter; and your application details if you apply to our affiliate programme. Payments are processed by Razorpay — we never see or store your card or UPI details.</p>
        <h2>How we use it</h2>
        <p>To deliver your order, send order updates, reply to you, and — only if you opted in — send little notes about new robots and prints. We don’t sell your data.</p>
        <h2>Cookies</h2>
        <p>We use essential cookies to keep you signed in and to remember an affiliate referral for 30 days. Your cart is stored in your own browser. We use Google Analytics to understand which pages and products people find useful (pages viewed, items added to cart, completed orders — never your payment details).</p>
        <h2>Your choices</h2>
        <p>Ask us to access, correct or delete your data at any time: <a href={`mailto:${site.email}`}>{site.email}</a>.</p>
      </article>
    </div>
  );
}
