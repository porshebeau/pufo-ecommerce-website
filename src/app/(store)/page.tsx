import Link from 'next/link';
import { CircleWord, CurlyArrow, Emphasis, GridPatch, Lightbulb, PeekBlob, RoboBuddy, SpeechBubble, SpikyStar, Wiggle } from '@/components/Characters';
import { Burst, Scribble, Sparkle, SquiggleRibbon } from '@/components/Doodles';
import { ProductCard } from '@/components/ProductCard';
import { listCategories, listFeatured } from '@/lib/catalog';
import { site } from '@/lib/site';

export const revalidate = 300;

export default async function HomePage() {
  const [featured, categories] = await Promise.all([listFeatured(3), listCategories()]);
  return (
    <>
      <section id="hero" aria-labelledby="hero-title">
        <div className="pill-field" aria-hidden="true">
          <span style={{ left: '8%', top: '10%' }} />
          <span style={{ left: '16%', top: '18%' }} />
          <span style={{ right: '10%', top: '12%' }} />
          <span style={{ right: '18%', top: '22%' }} />
        </div>
        <div className="creative-blob" aria-hidden="true" />
        <SquiggleRibbon />
        <Burst color="var(--pink)" className="hero-burst" />
        <SpikyStar color="var(--yellow)" className="hero-star" />
        <SpeechBubble color="var(--pink)" tail="left" className="hero-bubble">hello, you!</SpeechBubble>
        <Emphasis className="hero-emphasis" />
        <CurlyArrow className="hero-arrow" />
        <div className="hero-inner">
          <p className="hero-eyebrow">3D printed in India</p>
          <h1 id="hero-title" className="hero-h hero-logo">
            <HeroLogo />
            <span className="visually-hidden"> — cute desk robots and 3D-printed gadgets</span>
          </h1>
          <p className="hero-sub">{site.tagline}</p>
          <div className="creative-xo" aria-hidden="true" style={{ marginBottom: 'var(--sp-4)' }}>Xo</div>
          <div className="hero-btns">
            <Link className="btn-primary" href="/shop/robots">Meet the robots</Link>
            <Link className="btn-secondary" href="/shop/corporate-gifting">Corporate gifting</Link>
          </div>
        </div>
      </section>

      <div className="ribbon" aria-hidden="true">
        <div className="ribbon-track">
          {[0, 1].map((n) => (
            <span key={n} style={{ display: 'contents' }}>
              <span>Play · </span>
              <span>Craft · </span>
              <span>Company</span>
              <span>printed layer by layer</span>
              <span>Xo, PUFO</span>
              <span>Robots</span>
              <span>Planters</span>
              <span>Pen Pots</span>
              <span>Keychains</span>
              <span>Adopt a robot!</span>
            </span>
          ))}
        </div>
      </div>

      <section className="sec" aria-labelledby="featured-title">
        <div className="container">
          <p className="sec-eyebrow">Fresh off the printer</p>
          <h2 id="featured-title" className="sec-h">Small bots, made to be <Scribble>kept</Scribble>.</h2>
          <p className="sec-sub">Pocket-sized electronic desk robots and cheerful desk gadgets, printed layer by layer in small batches in India and assembled by hand.</p>
          <div className="products">
            {featured.map((product, index) => <ProductCard key={product.id} product={product} priority={index < 2} />)}
          </div>
          <p style={{ marginTop: 'var(--sp-4)' }}><Link className="btn-secondary" href="/shop">See every product</Link></p>
        </div>
      </section>

      <section className="sec" aria-labelledby="gift-title">
        <div className="container">
          <div className="feature-band">
            <Lightbulb style={{ right: '5%', top: '7%', width: 64 }} />
            <SpikyStar color="var(--pink)" style={{ right: '37%', bottom: '10%', width: 44 }} />
            <div>
              <p className="sec-eyebrow">Corporate gifting</p>
              <h2 id="gift-title" className="sec-h" style={{ fontSize: 'var(--step-3)' }}>Gifts your team will actually <Scribble color="var(--violet)">keep</Scribble>.</h2>
              <p style={{ color: 'rgba(var(--ink-rgb),0.72)' }}>Desk robots and ready-to-give boxes for teams, clients and new hires: a tech gift that stays on the desk. Planning Diwali gifts for a whole team? Write to us.</p>
              <div className="cta-actions">
                <Link className="btn-primary" href="/shop/corporate-gifting">Shop gift boxes</Link>
                <a className="btn-secondary" href={`mailto:${site.email}?subject=Corporate%20gifting`}>Email us</a>
              </div>
            </div>
            <div className="creative-arch" aria-hidden="true">
              <div className="creative-arch-brand">PUFO</div>
              <div className="creative-arch-variant">team box</div>
              <div className="creative-xo" style={{ fontSize: 'var(--step-2)' }}>Xo</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="made-title" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="feature-band" style={{ background: 'var(--cyan)' }}>
            <RoboBuddy style={{ right: '5%', top: '6%', width: 64 }} />
            <Wiggle color="var(--yellow)" className="band-wiggle" />
            <div>
              <p className="sec-eyebrow">How it&apos;s made</p>
              <h2 id="made-title" className="sec-h" style={{ fontSize: 'var(--step-3)' }}>Printed one <Scribble>layer</Scribble> at a time.</h2>
              <p style={{ color: 'rgba(var(--ink-rgb),0.72)' }}>Every PUFO robot starts as a sketch, becomes a 3D model and is printed in small batches in India — then finished, named and packed by hand. The fine lines on the surface are the print&apos;s fingerprint, so no two are exactly alike.</p>
              <div className="cta-actions">
                <Link className="btn-primary" href="/shop/robots">Meet the robots</Link>
                <Link className="btn-secondary" href="/our-story">Read our story</Link>
              </div>
            </div>
            <div className="creative-arch" aria-hidden="true">
              <div className="creative-arch-brand">PUFO</div>
              <div className="creative-arch-variant">layer by layer</div>
              <div className="creative-xo" style={{ fontSize: 'var(--step-2)' }}>Xo</div>
            </div>
          </div>
        </div>
      </section>

      <section className="sec" aria-labelledby="categories-title" style={{ paddingTop: 0 }}>
        <div className="container">
          <p className="sec-eyebrow">Browse the shelf</p>
          <h2 id="categories-title" className="sec-h" style={{ fontSize: 'var(--step-3)' }}>Shop by <CircleWord color="var(--pink)">category</CircleWord></h2>
          <nav className="chips" aria-label="Product categories">
            {categories.map((category) => <Link className="chip" key={category.slug} href={`/shop/${category.slug}`}>{category.name}</Link>)}
          </nav>
        </div>
      </section>

      <section className="sec" id="story" aria-labelledby="promise-title" style={{ paddingTop: 0 }}>
        <div className="container">
          <div className="about-block">
            <Burst color="var(--lime)" style={{ left: '5%', top: '10%', width: 72 }} />
            <PeekBlob color="var(--bubblegum)" className="promise-blob" />
            <Sparkle color="var(--yellow)" style={{ right: '8%', top: '14%', width: 28 }} />
            <GridPatch color="var(--lime)" style={{ right: '5%', bottom: '10%', width: 64 }} />
            <h2 id="promise-title" className="visually-hidden">The PUFO promise</h2>
            <blockquote className="about-q">“{site.promise}”</blockquote>
            <div className="about-xo" aria-hidden="true">Xo</div>
            <p className="about-mission">We design and 3D print small, cheerful things — robots, desk friends and little useful pieces — that make an ordinary desk feel like yours.</p>
          </div>
          <div className="products" style={{ marginTop: 'var(--sp-4)' }}>
            {[
              { title: 'Play', body: 'Joy does not need a reason. Some things exist just to make you grin.', bg: 'var(--lime)', doodle: <SpikyStar color="var(--pink)" className="pillar-doodle" /> },
              { title: 'Craft', body: 'Sketched, modelled and printed layer by layer in India, then finished by hand.', bg: 'var(--bubblegum)', doodle: <SpeechBubble color="var(--lime)" tail="left" className="pillar-bubble">beep boop!</SpeechBubble> },
              { title: 'Company', body: 'A little robot on the desk is someone to say hi to on a long day.', bg: 'var(--yellow)', doodle: <Lightbulb color="var(--paper)" className="pillar-doodle" style={{ width: 40, top: 8 }} /> }
            ].map((pillar) => (
              <div key={pillar.title} className="pillar-card" style={{ background: pillar.bg }}>
                {pillar.doodle}
                <h3>{pillar.title}</h3>
                <p style={{ color: 'rgba(var(--ink-rgb),0.72)' }}>{pillar.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingTop: 0 }} aria-labelledby="earn-title">
        <div className="container">
          <div className="newsletter" style={{ background: 'var(--orange)' }}>
            <div>
              <p className="sec-eyebrow" style={{ margin: '0 0 0.5rem', color: 'var(--ink)' }}>Earn with PUFO</p>
              <h2 id="earn-title" style={{ fontFamily: 'var(--ff-display)', fontWeight: 800, fontSize: 'var(--step-2)', letterSpacing: '-0.04em' }}>Share the robots. Earn 15% commission.</h2>
            </div>
            <div style={{ position: 'relative' }}>
              <CurlyArrow className="earn-arrow" />
              <Emphasis className="earn-emphasis" />
              <Link className="btn-primary" href="/earn">Join the programme</Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

/** The hero logo (vector): the horizontal wordmark on wide screens, the stacked lockup on phones. */
function HeroLogo() {
  return (
    <picture>
      <source media="(min-width: 641px)" srcSet="/brand/pufo-logo.svg" width={1411} height={204} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/brand/pufo-logo-stacked.svg" alt="PUFO" width={716} height={449} fetchPriority="high" loading="eager" className="hero-logo-img" />
    </picture>
  );
}
