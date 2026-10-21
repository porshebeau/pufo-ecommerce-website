import type { Metadata, Viewport } from 'next';
import { DM_Sans, Dancing_Script, Fraunces, Syne } from 'next/font/google';
import { Analytics } from '@/components/analytics/Analytics';
import { organizationJsonLd, jsonLdScript } from '@/lib/jsonld';
import { SITE_URL, site } from '@/lib/site';
import './globals.css';

const syne = Syne({ subsets: ['latin'], weight: ['700', '800'], variable: '--font-syne', display: 'swap' });
const fraunces = Fraunces({ subsets: ['latin'], style: ['italic'], weight: ['300'], variable: '--font-fraunces', display: 'swap' });
const dancing = Dancing_Script({ subsets: ['latin'], weight: ['700'], variable: '--font-dancing', display: 'swap' });
const dmSans = DM_Sans({ subsets: ['latin'], weight: ['300', '400', '500', '600'], variable: '--font-dm-sans', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: site.title, template: '%s · PUFO' },
  description: site.description,
  applicationName: site.name,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: site.name, locale: site.locale, url: '/', title: site.title, description: site.description },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  formatDetection: { telephone: false }
};

export const viewport: Viewport = { themeColor: '#F2F0EA', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" data-scroll-behavior="smooth" className={`${syne.variable} ${fraunces.variable} ${dancing.variable} ${dmSans.variable}`}>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdScript(organizationJsonLd())} />
        {children}
      </body>
      <Analytics />
    </html>
  );
}
