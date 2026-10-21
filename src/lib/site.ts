export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export const site = {
  name: 'PUFO',
  tagline: 'joy, given shape.',
  title: 'PUFO — Cute Desk Robots & 3D-Printed Gadgets in India',
  description:
    // Keep in sync with HOME_DESCRIPTION in scripts/seo-copy.ts
    'Cute electronic desk robots, 3D-printed desk gadgets and corporate tech gifts, designed and printed in India. Joy, given shape.',
  promise: 'Every PUFO is sketched, printed layer by layer and finished by hand, so a little joy can sit on your desk. Look after it — it’s yours now.',
  // Public claim (user wording, 21 Oct 2026). Keep every mention of it on these lines.
  madeByHer: {
    title: 'Made by her',
    note: 'Includes crochet flowers made by single mothers and rural women in India, helping them become independent.',
    intro: 'Our crochet flowers are handmade by single mothers and rural women in India. Every box with crochet in it helps them earn and become independent.'
  },
  email: 'hello@pufo.in',
  instagram: 'https://www.instagram.com/pufo',
  locale: 'en_IN',
  currency: 'INR'
} as const;

export function absoluteUrl(path = '/') {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
