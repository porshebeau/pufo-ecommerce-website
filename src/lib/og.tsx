import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

const fontDir = join(process.cwd(), 'assets/fonts');
const fonts = Promise.all([
  readFile(join(fontDir, 'syne-800.ttf')),
  readFile(join(fontDir, 'fraunces-300-italic.ttf')),
  readFile(join(fontDir, 'dancing-script-700.ttf'))
]).then(([syne, fraunces, dancing]) => [
  { name: 'Syne', data: syne, weight: 800 as const, style: 'normal' as const },
  { name: 'Fraunces', data: fraunces, weight: 300 as const, style: 'italic' as const },
  { name: 'Dancing Script', data: dancing, weight: 700 as const, style: 'normal' as const }
]);

export const ogSize = { width: 1200, height: 630 };

// Official logo artwork (public/brand, built by scripts/build-brand-assets.cjs) as data URIs for Satori.
const brandDir = join(process.cwd(), 'public/brand');
const logos = Promise.all([readFile(join(brandDir, 'pufo-logo.png')), readFile(join(brandDir, 'pufo-logo-stacked.png'))])
  .then(([horizontal, stacked]) => ({
    horizontal: `data:image/png;base64,${horizontal.toString('base64')}`,
    stacked: `data:image/png;base64,${stacked.toString('base64')}`
  }));

// Same palette as globals.css; OG rendering can't read CSS variables. [background, blob accent]
const INK = '#121014';
const toneColours: Record<string, [string, string]> = {
  lime: ['#B7F013', '#FF2E93'], // site-wide image, matches the home hero
  lavender: ['#6D3DEB', '#B7F013'],
  orchid: ['#F48FD6', '#6D3DEB'],
  sun: ['#FFE02E', '#FF2E93'],
  mint: ['#1DB256', '#B7F013'],
  salmon: ['#F4745A', '#FFE02E'],
  sky: ['#1ED4EC', '#3348FF'],
  blush: ['#FF2E93', '#FF8A1F']
};
const PILLS = ['#FF2E93', '#6D3DEB', '#FF8A1F', '#1ED4EC'];

/** Brand composition grammar: field → pills → blob → PUFO / editorial line / Xo. */
export async function brandOgImage({ eyebrow, title, line, tone = 'lavender' }: { eyebrow: string; title: string; line: string; tone?: string }) {
  const [bg, accent] = toneColours[tone] ?? toneColours.lavender;
  // Violet takes paper text; every other fill takes ink.
  const text = tone === 'lavender' ? '#F2F0EA' : INK;
  const { horizontal, stacked } = await logos;
  const isBrandCard = title === 'PUFO';   // the site-wide image shows the stacked logo instead of a typed title
  return {
    fonts: await fonts,
    element: (
      <div style={{ width: '100%', height: '100%', display: 'flex', position: 'relative', background: bg, color: text, fontFamily: 'Syne' }}>
        {[[960, 170], [1040, 210], [1110, 160], [990, 250]].map(([x, y], i) => (
          <div key={`${x}-${y}`} style={{ position: 'absolute', left: x, top: y, width: 24, height: 44, borderRadius: 12, background: PILLS[i] }} />
        ))}
        <div style={{ position: 'absolute', right: -90, bottom: -110, width: 420, height: 420, background: accent, borderRadius: '67% 33% 41% 59% / 47% 63% 37% 53%' }} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center', padding: '0 110px', width: '100%' }}>
          <div style={{ fontSize: 26, letterSpacing: 6, textTransform: 'uppercase', opacity: 0.55, fontFamily: 'Syne' }}>{eyebrow}</div>
          {isBrandCard ? (
            // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
            <img src={stacked} width={380} height={238} style={{ marginTop: 22 }} />
          ) : (
            <div style={{ fontSize: title.length > 18 ? 96 : 130, fontWeight: 800, letterSpacing: -6, lineHeight: 1, marginTop: 16 }}>{title}</div>
          )}
          <div style={{ fontFamily: 'Fraunces', fontStyle: 'italic', fontWeight: 300, fontSize: 48, opacity: 0.7, marginTop: 20, maxWidth: 900 }}>{line}</div>
          <div style={{ fontFamily: 'Dancing Script', fontSize: 64, opacity: 0.6, marginTop: 18 }}>Xo</div>
        </div>
        {!isBrandCard && (
          // The logo sits on a paper pill: its pink PU disappears on violet, coral, pink and cyan fields.
          <div style={{ position: 'absolute', right: 90, top: 56, display: 'flex', background: '#F2F0EA', borderRadius: 40, padding: '16px 28px' }}>
            {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
            <img src={horizontal} width={250} height={36} />
          </div>
        )}
      </div>
    )
  };
}
