import type { MetadataRoute } from 'next';
import { absoluteUrl, SITE_URL } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  const isProduction = process.env.VERCEL_ENV ? process.env.VERCEL_ENV === 'production' : !SITE_URL.includes('localhost');
  return {
    rules: isProduction
      ? [{ userAgent: '*', allow: '/', disallow: ['/admin', '/account', '/cart', '/checkout', '/orders/', '/login', '/register', '/search', '/api/'] }]
      : [{ userAgent: '*', disallow: '/' }], // never let a staging/local URL get indexed
    sitemap: absoluteUrl('/sitemap.xml'),
    host: SITE_URL
  };
}
