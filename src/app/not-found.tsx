import Link from 'next/link';
import { PeekBlob, SpeechBubble } from '@/components/Characters';
import { SiteFooter } from '@/components/SiteFooter';
import { SiteHeader } from '@/components/SiteHeader';

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="page-wrap" style={{ textAlign: 'center', minHeight: '60vh', position: 'relative', overflow: 'hidden' }}>
        <PeekBlob className="notfound-blob" />
        <SpeechBubble color="var(--lime)" tail="left" className="notfound-bubble">beep?</SpeechBubble>
        <p className="sec-eyebrow">404</p>
        <h1 className="sec-h">This page wandered off.</h1>
        <p className="pdp-lede" style={{ maxWidth: '40ch', margin: '0 auto var(--sp-4)' }}>Probably chasing a robot. Everything else is still here, waiting.</p>
        <div className="hero-btns">
          <Link className="btn-primary" href="/shop">Shop the collection</Link>
          <Link className="btn-secondary" href="/">Go home</Link>
        </div>
        <div className="creative-xo" style={{ marginTop: 'var(--sp-4)' }}>Xo</div>
      </main>
      <SiteFooter />
    </>
  );
}
