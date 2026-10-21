import Image from 'next/image';
import Link from 'next/link';
import { PeekBlob } from './Characters';
import { listCategories } from '@/lib/catalog';
import { site } from '@/lib/site';
import { NewsletterForm } from './forms/NewsletterForm';

export async function SiteFooter() {
  const categories = await listCategories();
  return (
    <footer>
      <PeekBlob color="var(--violet)" className="footer-peek" />
      <div className="container">
        <div className="footer-grid">
          <div>
            <div className="footer-logo">
              <Image src="/brand/pufo-logo-dark-bg.svg" alt="PUFO" width={1411} height={203} unoptimized />
            </div>
            <div className="footer-tag">{site.tagline}</div>
            <div style={{ marginTop: 'var(--sp-3)' }}>
              <NewsletterForm />
            </div>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">Shop</h2>
            {categories.map((category) => (
              <Link key={category.slug} href={`/shop/${category.slug}`}>{category.name}</Link>
            ))}
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">PUFO</h2>
            <Link href="/our-story">Our story</Link>
            <Link href="/earn">Earn with PUFO</Link>
            <Link href="/help">Shipping &amp; returns</Link>
            <Link href="/account">Your account</Link>
          </div>
          <div className="footer-col">
            <h2 className="footer-heading">Stay close</h2>
            <a href={site.instagram} rel="noopener">Instagram</a>
            <a href={`mailto:${site.email}`}>{site.email}</a>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} PUFO · 3D printed in India</span>
          <span>Play · Craft · Company</span>
          <span style={{ fontFamily: 'var(--ff-voice)', fontWeight: 700, fontSize: '1.25rem', letterSpacing: 0 }}>Xo</span>
        </div>
      </div>
    </footer>
  );
}
