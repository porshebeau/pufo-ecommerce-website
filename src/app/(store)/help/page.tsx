import type { Metadata } from 'next';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { BubbleBuddy, Lightbulb } from '@/components/Characters';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Shipping, returns & help',
  description: 'PUFO ships across India in 2–6 days, free over ₹999. Unopened items can be returned within 7 days. Cash on delivery and UPI accepted.',
  alternates: { canonical: '/help' }
};

const faqs = [
  ['How long does delivery take?', 'We hand-pack and dispatch in 1–2 working days. Delivery across India takes 2–6 days depending on your PIN code.'],
  ['How much is shipping?', 'Free on orders over ₹999 after discounts. Below that, shipping is a flat ₹79.'],
  ['Which payment methods do you accept?', 'UPI, cards, netbanking and wallets through Razorpay, plus cash on delivery (₹50 handling).'],
  ['Can I return something?', 'Unopened items can be returned within 7 days of delivery. Write to us and we’ll arrange a pickup. Opened bath and body items in our gift boxes can’t be returned for hygiene reasons, but if anything arrives damaged or broken, we’ll replace it.'],
  ['Can you add a gift note?', 'Yes — add one at checkout and we’ll handwrite it on a PUFO card.'],
  ['What are the robots and prints made of?', 'Shells are 3D printed in PLA, and the robots have electronics inside. Keep them away from water, and out of hot cars and direct afternoon sun, because PLA softens in heat. Wipe clean with a dry cloth.'],
  ['Do you do corporate gifting?', 'Yes. Our gift boxes are ready to order in the shop, with a note at checkout. Ordering for a whole team? Write to us and we’ll help you plan it.']
];

export default function HelpPage() {
  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Help', path: '/help' }]} />
      <article className="prose">
        <p className="sec-eyebrow">Help</p>
        <h1 className="sec-h gutter-anchor">Shipping, returns &amp; questions.<Lightbulb className="gutter-doodle" style={{ width: 110 }} /></h1>
        {faqs.map(([q, a]) => (
          <section key={q}>
            <h2>{q}</h2>
            <p>{a}</p>
          </section>
        ))}
        <h2 className="gutter-anchor">Still wondering?<BubbleBuddy color="var(--cyan-soft)" className="gutter-doodle" /></h2>
        <p>Write to <a href={`mailto:${site.email}`} style={{ textDecoration: 'underline' }}>{site.email}</a> — a real person replies within one working day.</p>
      </article>
    </div>
  );
}
