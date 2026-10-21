import type { Metadata } from 'next';
import Link from 'next/link';
import { Breadcrumbs } from '@/components/Breadcrumbs';
import { Scribble } from '@/components/Doodles';
import { BubbleBuddy, Lightbulb, MascotSays, RoboBuddy, Starry } from '@/components/Characters';
import { site } from '@/lib/site';

export const metadata: Metadata = {
  title: 'Our story — cute 3D-printed robots from India',
  description: 'PUFO designs cute electronic desk robots and 3D-printed desk gadgets in India, printed layer by layer and assembled by hand.',
  alternates: { canonical: '/our-story' }
};

export default function OurStoryPage() {
  return (
    <div className="page-wrap">
      <Breadcrumbs items={[{ name: 'Home', path: '/' }, { name: 'Our story', path: '/our-story' }]} />
      <article className="prose">
        <p className="sec-eyebrow">Our story</p>
        <h1 className="sec-h">Joy, given <Scribble>shape</Scribble>.</h1>
        <p className="pdp-lede">To make the everyday a little more fun to look at.</p>
        <p>PUFO began with a sketchbook full of small characters that wanted to exist. Now we design and 3D print them in India: pocket-sized robots, desk friends and little useful things, each with a name and a mood.</p>
        <h2 className="gutter-anchor">Play<Starry color="var(--lime)" className="gutter-doodle" /></h2>
        <p>Joy does not need a reason. Some things exist just to make you grin, and that is reason enough to make them.</p>
        <h2>Craft</h2>
        <p>Every piece is sketched, modelled and printed layer by layer, then finished by hand. The fine lines on the surface are the print’s fingerprint, so no two are exactly alike.</p>
        <h2 className="gutter-anchor">Company<RoboBuddy className="gutter-doodle" /></h2>
        <p>A little robot on the desk is someone to say hi to on a long day. That is the whole job, and they take it very seriously.</p>
        <h2 className="gutter-anchor">How we make it<Lightbulb className="gutter-doodle" style={{ width: 110 }} /></h2>
        <p>We print in small batches in PLA, then fit each robot’s electronics by hand, check it over and name it before it’s packed. Our packaging is loud on purpose: lime tissue, hot-pink ribbon, hand-drawn doodles and a handwritten Xo, because every PUFO is signed.</p>
        <h2>Corporate gifting</h2>
        <p>We still pack our original handmade range (bath salts, candles, crochet and cards) into ready-to-give boxes for teams, clients and new hires, while stocks last.</p>
        <p><Link className="btn-sm ghost" href="/shop/corporate-gifting">See the gift boxes</Link></p>
        <blockquote className="about-q" style={{ color: 'var(--ink)', margin: 'var(--sp-5) 0 var(--sp-1)', maxWidth: 'none' }}>“{site.promise}”</blockquote>
        <div className="creative-xo" aria-hidden="true">Xo</div>
        <div style={{ marginTop: 'var(--sp-5)', textAlign: 'left' }}><MascotSays mascot={<BubbleBuddy color="var(--pink-soft)" />} bubble="var(--yellow)">see you soon!</MascotSays></div>
        <p style={{ marginTop: 'var(--sp-4)' }}><Link className="btn-primary" href="/shop/robots">Meet the robots</Link></p>
      </article>
    </div>
  );
}
