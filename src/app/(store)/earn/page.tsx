import type { Metadata } from 'next';
import { AffiliateForm } from '@/components/forms/AffiliateForm';
import { BubbleBuddy, Noodle, SpeechBubble, Starry } from '@/components/Characters';

export const metadata: Metadata = {
  title: 'Earn with PUFO — affiliate programme for creators',
  description: 'Join the PUFO affiliate programme: earn 15% commission sharing cute 3D-printed robots and desk gifts, with a 10% code for your community and monthly payouts.',
  alternates: { canonical: '/earn' }
};

export default function EarnPage() {
  return (
    <div className="page-wrap">
      <section className="about-block earn-hero" style={{ textAlign: 'left' }} aria-labelledby="earn-title">
        <Noodle className="earn-noodle" />
        <SpeechBubble color="var(--pink)" className="earn-bubble">you in?</SpeechBubble>
        <p className="sec-eyebrow" style={{ color: 'var(--paper)' }}>Affiliate programme</p>
        <h1 id="earn-title" className="sec-h" style={{ color: 'var(--paper)' }}>Earn with PUFO.</h1>
        <p className="sec-sub" style={{ color: 'var(--paper)', marginBottom: 'var(--sp-4)' }}>Share little robots that make people grin. When your community discovers PUFO through you, you earn commission.</p>
        <div className="products" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))' }}>
          {[['15%', 'commission on delivered orders'], ['10%', 'off for your community with your code'], ['Monthly', 'payouts with clear reporting']].map(([big, small]) => (
            <div key={big} style={{ background: 'rgba(var(--paper-rgb),0.06)', border: '1px solid rgba(var(--paper-rgb),0.1)', borderRadius: 'var(--r-md)', padding: 'var(--sp-3)' }}>
              <strong style={{ display: 'block', fontFamily: 'var(--ff-display)', fontSize: 'var(--step-3)', color: 'var(--lime)' }}>{big}</strong>
              <span style={{ color: 'var(--paper)' }}>{small}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="two-col-layout" id="apply" aria-labelledby="apply-title" style={{ marginTop: 'var(--sp-8)' }}>
        <div>
          <p className="sec-eyebrow">Apply to join</p>
          <h2 id="apply-title" className="sec-h">Share what you love.</h2>
          <p className="about-q" style={{ color: 'var(--ink)', margin: '0 0 var(--sp-3)', maxWidth: 'none' }}>“For the people who already hand joy to their friends.”</p>
          <ol style={{ display: 'grid', gap: 'var(--sp-2)' }}>
            {['Tell us a little about you and where you create.', 'We read every application and reply within 5 working days.', 'Once approved, we email your code and link. Log in with the same email to see your orders and earnings.'].map((step, index) => (
              <li key={step} style={{ display: 'flex', gap: 'var(--sp-2)', color: 'rgba(var(--ink-rgb),0.75)' }}>
                <b style={{ fontFamily: 'var(--ff-display)', fontWeight: 800 }}>0{index + 1}</b>{step}
              </li>
            ))}
          </ol>
          <div className="prose" style={{ marginTop: 'var(--sp-4)' }}>
            <h3 style={{ fontFamily: 'var(--ff-display)', fontWeight: 800 }}>How commission works</h3>
            <p>Share your link (pufo.in/?ref=YOURCODE) or your code. Orders are attributed for 30 days after someone visits through your link. Commission becomes payable once the order is delivered, and is paid monthly.</p>
          </div>
          <BubbleBuddy color="var(--bubblegum)" className="earn-bubbles" />
        </div>
        <div className="earn-form-wrap">
          <Starry color="var(--lime)" className="earn-form-star" />
          <AffiliateForm />
        </div>
      </section>
    </div>
  );
}
