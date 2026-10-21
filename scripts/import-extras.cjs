/**
 * Imports the hand-picked doodles in design/doodles/extras/ (Canva SVG exports, kept untouched as the
 * source) into the PUFO theme:
 *
 *   node scripts/import-extras.cjs      (or: npm run import:extras)
 *
 * For every VECTOR file it: snaps near-miss colours onto the brand palette, crops the canvas to the
 * artwork (only the viewBox changes, never the shapes), namespaces ids so pieces can be inlined
 * together, and gives it a real name. Output (design files only; nothing is added to the website):
 *   design/doodles/stickers/<name>.svg   for Figma / Illustrator / Canva
 *   design/doodles/stickers/pufo-sticker-sheet.svg
 *
 * Files that are PNGs wrapped in an SVG (Canva does this for some elements) are refused: they would
 * blur when scaled. Replace them with true vector exports and add them to NAMES.
 */
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'design', 'doodles', 'extras');
const DESIGN = path.join(ROOT, 'design', 'doodles', 'stickers');

/** source file → [name, group, alt-free description for the README/sheet] */
const NAMES = {
  2: ['loop-orange', 'squiggles'], 3: ['loop-coral', 'squiggles'], 4: ['loop-lime', 'squiggles'],
  5: ['zigzag-violet', 'squiggles'], 6: ['zigzag-blue', 'squiggles'],
  7: ['wave-pink', 'squiggles'], 8: ['wave-lime', 'squiggles'], 9: ['curl-blue', 'squiggles'],
  12: ['spring-pink', 'squiggles'], 13: ['spring-violet', 'squiggles'], 14: ['spring-blue', 'squiggles'], 15: ['squiggle-blue', 'squiggles'],
  10: ['swoosh-arrow-ink', 'marks'], 11: ['swoosh-arrow-blue', 'marks'],
  16: ['shine-lines-ink', 'marks'], 17: ['shine-lines-orange', 'marks'],
  18: ['pow-bubblegum', 'bursts'], 19: ['pow-yellow', 'bursts'], 20: ['pow-spiky-yellow', 'bursts'], 21: ['pow-sparks-yellow', 'bursts'],
  22: ['pow-halftone-yellow', 'bursts'], 23: ['pow-halftone-green', 'bursts'], 24: ['pow-coral', 'bursts'],
  26: ['face-smug', 'faces'], 27: ['face-sweet', 'faces'], 28: ['face-grin', 'faces'], 29: ['face-grumpy', 'faces'],
  37: ['face-surprised', 'faces'], 38: ['face-bashful', 'faces'], 41: ['face-worried', 'faces'],
  32: ['shouty', 'characters'], 33: ['puff', 'characters'], 39: ['drizzle', 'characters'], 40: ['bean', 'characters'],
  42: ['fret', 'characters'], 43: ['gloop', 'characters'], 44: ['jelly', 'characters'], 45: ['ribbit', 'characters']
};

// Violet ramp for the shaded purple characters (Fret, Jelly): violet-soft → violet, so the shading stays.
const mix = (a, b, t) => '#' + [0, 2, 4].map((i) => {
  const x = parseInt(a.slice(1 + i, 3 + i), 16), y = parseInt(b.slice(1 + i, 3 + i), 16);
  return Math.round(x + (y - x) * t).toString(16).padStart(2, '0');
}).join('').toUpperCase();
const VSOFT = '#D8CBFF', VIOLET = '#6D3DEB', INK = '#121014';

/** Off-palette colours → palette (globals.css). Anything already on-palette passes through. */
const COLOURS = {
  '#ff0077': '#FF2E93',
  '#000000': INK, '#020202': INK, '#231815': INK, '#232323': INK, '#332c2b': INK, '#5c5c5c': INK,
  '#f7f7f7': '#FFFFFF',
  '#c4ffff': '#B5F0F8',                           // cyan-soft
  '#6dabff': '#1ED4EC',                           // tear drops → cyan
  '#ff80b2': '#F48FD6',                           // tongue → bubblegum
  '#ede1ff': mix(VSOFT, '#FFFFFF', 0.4), '#c7aeff': VSOFT, '#bca4ff': VSOFT,
  '#bc95ff': mix(VSOFT, VIOLET, 0.45), '#ac84ff': mix(VSOFT, VIOLET, 0.45),
  '#9777ed': mix(VSOFT, VIOLET, 0.65), '#8067db': mix(VSOFT, VIOLET, 0.85),
  '#7556ba': VIOLET, '#6d57bc': VIOLET
};
const PALETTE = new Set(['#f2f0ea', '#f5e6c4', '#e2e0da', '#121014', '#b7f013', '#1db256', '#ffe02e', '#ff8a1f', '#f4745a', '#ff2e93', '#f48fd6',
  '#6d3deb', '#3348ff', '#1ed4ec', '#e3fa9e', '#ffc6e2', '#fff3a3', '#b5f0f8', '#d8cbff', '#fccabb', '#ffffff',
  ...Object.values(COLOURS).map((c) => c.toLowerCase())]);

function recolour(svg, file) {
  return svg.replace(/(fill|stroke)="(#[0-9a-fA-F]{6})"/g, (_, attr, hex) => {
    const out = COLOURS[hex.toLowerCase()] ?? hex;
    if (!PALETTE.has(out.toLowerCase())) throw new Error(`${file}: ${hex} is not on the palette; add it to COLOURS`);
    return `${attr}="${out}"`;
  });
}

/** Crop to the artwork, measured from the alpha channel of a high-resolution render. */
async function crop(svg) {
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
  const px = 2400;
  const { data, info } = await sharp(Buffer.from(svg), { density: 600 }).resize({ width: px }).raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, maxX = -1, minY = info.height, maxY = -1;
  for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) {
    if (data[(y * info.width + x) * info.channels + 3] > 0) {
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
    }
  }
  const unit = vw / info.width, pad = 2 * unit, r = (n) => Math.round(n * 100) / 100;
  const x = r(vx + minX * unit - pad), y = r(vy + minY * unit - pad);
  const w = r((maxX - minX + 1) * unit + 2 * pad), h = r((maxY - minY + 1) * unit + 2 * pad);
  return { x, y, w, h };
}

function clean(svg, name, box) {
  const ids = [...svg.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  for (const id of ids) svg = svg.replaceAll(`id="${id}"`, `id="${name}-${id}"`).replaceAll(`url(#${id})`, `url(#${name}-${id})`);
  return svg
    .replace(/<svg[^>]*>/, `<svg xmlns="http://www.w3.org/2000/svg" width="${box.w}" height="${box.h}" viewBox="${box.x} ${box.y} ${box.w} ${box.h}">`)
    .replace(/\s(fill-opacity|stroke-opacity)="1"/g, '')
    .replace(/\s+xmlns:xlink="[^"]*"/g, '');
}

(async () => {
  fs.mkdirSync(DESIGN, { recursive: true });
  for (const f of fs.readdirSync(DESIGN)) if (f.endsWith('.svg')) fs.rmSync(path.join(DESIGN, f));
  const manifest = {};
  const skipped = [];
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith('.svg')).sort((a, b) => parseInt(a) - parseInt(b));
  for (const file of files) {
    const raw = fs.readFileSync(path.join(SRC, file), 'utf8');
    const key = parseInt(file);
    if (/<image\b/.test(raw)) { skipped.push(`${file} (PNG inside an SVG, not vector)`); continue; }
    if (!NAMES[key]) { skipped.push(`${file} (no name yet: add it to NAMES)`); continue; }
    const [name, group] = NAMES[key];
    const coloured = recolour(raw, file);
    const box = await crop(coloured);
    const out = clean(coloured, name, box);
    fs.writeFileSync(path.join(DESIGN, `${name}.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${out}\n`);
    manifest[name] = { group, width: box.w, height: box.h, svg: out };
  }

  // One artboard with everything, grouped: import once and ungroup.
  const CELL = 200, PAD = 22, COLS = 8;
  const names = Object.keys(manifest);
  const cells = names.map((name, i) => {
    const body = manifest[name].svg;
    const { width: vw, height: vh } = manifest[name];
    const [vx, vy] = body.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const s = (CELL - 2 * PAD) / Math.max(vw, vh);
    const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * (CELL + 26);
    const ox = x + PAD + (CELL - 2 * PAD - vw * s) / 2, oy = y + PAD + (CELL - 2 * PAD - vh * s) / 2;
    const inner = body.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
    return `<g id="${name}"><rect x="${x + 6}" y="${y + 6}" width="${CELL - 12}" height="${CELL - 12}" rx="20" fill="#F2F0EA"/>`
      + `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${s.toFixed(4)}) translate(${-vx} ${-vy})">${inner}</g>`
      + `<text x="${x + CELL / 2}" y="${y + CELL + 10}" text-anchor="middle" font-family="DM Sans, Arial, sans-serif" font-size="14" fill="${INK}">${name}</text></g>`;
  });
  const W = COLS * CELL, H = Math.ceil(names.length / COLS) * (CELL + 26);
  fs.writeFileSync(path.join(DESIGN, 'pufo-sticker-sheet.svg'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">\n<rect width="100%" height="100%" fill="#FFFFFF"/>\n${cells.join('\n')}\n</svg>\n`);

  console.log(`Imported ${names.length} vector stickers → design/doodles/stickers/`);
  if (skipped.length) console.log(`Skipped ${skipped.length}:\n  ${skipped.join('\n  ')}`);
})();
