/**
 * Builds every logo, symbol and icon file from the official VECTOR artwork in assets/brand-source/
 * (the official SVGs; pink #FF2E93, black, white).
 *
 *   node scripts/build-brand-assets.cjs      (or: npm run build:brand)
 *
 * SVG is published wherever it can be used (site, print, design files), cropped tightly to the
 * artwork: only the viewBox changes, never the shapes. PNGs are rendered from the vectors only
 * where SVG isn't supported: email, social share images, app icons, Google's organisation logo.
 */
const path = require('node:path');
const fs = require('node:fs');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'assets', 'brand-source');
const WEB = path.join(ROOT, 'public', 'brand');
const PRINT = path.join(ROOT, 'print', 'logo');
const DESIGN = path.join(ROOT, 'design', 'logo');
const APP = path.join(ROOT, 'src', 'app');
const ICONS = path.join(ROOT, 'public', 'icons');
const LIME = '#B7F013';

const LOGOS = {
  'pufo-logo': 'pufo-logo-light.svg',                       // horizontal, light backgrounds
  'pufo-logo-dark-bg': 'pufo-logo-dark-bg.svg',             // horizontal, dark
  'pufo-logo-stacked': 'pufo-logo-stacked-light.svg',       // PU over FO, light
  'pufo-logo-stacked-dark-bg': 'pufo-logo-stacked-dark-bg.svg',
  'pufo-symbol': 'pufo-symbol-light.svg',                   // U over O, light
  'pufo-symbol-dark-bg': 'pufo-symbol-dark-bg.svg'
};

/**
 * Crop an SVG's canvas to its artwork. Shapes are untouched: only the viewBox changes.
 * Measured from the alpha channel of a high-resolution render (sharp's trim() compares colour,
 * and black lettering matches a transparent-black background, so it can't be used here).
 */
async function tighten(file) {
  const svg = fs.readFileSync(path.join(SRC, file), 'utf8');
  const [vx, vy, vw, vh] = svg.match(/viewBox="([^"]+)"/)[1].trim().split(/\s+/).map(Number);
  const px = 3000; // measuring resolution: 0.5 viewBox units per pixel
  const docWidth = Number(svg.match(/<svg[^>]*?\swidth="(\d+(?:\.\d+)?)/)[1]);
  const { data, info } = await sharp(Buffer.from(svg), { density: (72 * px) / docWidth }).resize({ width: px }).raw().toBuffer({ resolveWithObject: true });
  let minX = info.width, maxX = -1, minY = info.height, maxY = -1;
  for (let y = 0; y < info.height; y++) {
    for (let x = 0; x < info.width; x++) {
      if (data[(y * info.width + x) * info.channels + 3] > 0) {
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      }
    }
  }
  const unit = vw / info.width;
  const pad = 3 * unit; // a hair of breathing room so anti-aliased edges never clip
  const r = (n) => Math.round(n * 100) / 100;
  const [x, y] = [r(vx + minX * unit - pad), r(vy + minY * unit - pad)];
  const [w, h] = [r((maxX - minX + 1) * unit + 2 * pad), r((maxY - minY + 1) * unit + 2 * pad)];
  const out = svg
    .replace(/viewBox="[^"]+"/, `viewBox="${x} ${y} ${w} ${h}"`)
    .replace(/(<svg[^>]*?)\swidth="[^"]+"/, `$1 width="${w}"`)
    .replace(/(<svg[^>]*?)\sheight="[^"]+"/, `$1 height="${h}"`);
  return { svg: out, width: w, height: h };
}

const raster = (svg, width) => sharp(Buffer.from(svg), { density: 600 }).resize({ width }).png({ compressionLevel: 9 });

function log(file, detail) { console.log(path.relative(ROOT, file).padEnd(52), detail); }

async function icon(symbolSvg, size, out, { radius = 0, fill = 0.62 } = {}) {
  const symbol = await sharp(Buffer.from(symbolSvg), { density: 600 }).resize({ height: Math.round(size * fill) }).png().toBuffer();
  const meta = await sharp(symbol).metadata();
  const base = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${radius}" fill="${LIME}"/></svg>`);
  await sharp(base).composite([{ input: symbol, left: Math.round((size - meta.width) / 2), top: Math.round((size - meta.height) / 2) }]).png({ compressionLevel: 9 }).toFile(out);
  log(out, `${size}×${size}`);
}

(async () => {
  for (const dir of [WEB, PRINT, DESIGN, ICONS]) fs.mkdirSync(dir, { recursive: true });
  const t = {};
  for (const [name, file] of Object.entries(LOGOS)) {
    t[name] = await tighten(file);
    for (const dir of [WEB, PRINT, DESIGN]) {
      const out = path.join(dir, `${name}.svg`);
      fs.writeFileSync(out, t[name].svg);
      if (dir === WEB) log(out, `vector ${t[name].width} × ${t[name].height} units`);
    }
  }
  console.log('  (same SVGs copied to print/logo/ and design/logo/)');

  // PNG only where SVG can't be used
  const png = async (name, width, out) => { const info = await raster(t[name].svg, width).toFile(out); log(out, `${info.width}×${info.height}`); };
  await png('pufo-logo', 1400, path.join(WEB, 'pufo-logo.png'));                  // email
  await png('pufo-logo-stacked', 1200, path.join(WEB, 'pufo-logo-stacked.png'));  // social share images

  // Google's organisation logo: square, white, stacked lockup with breathing room.
  const stacked = await raster(t['pufo-logo-stacked'].svg, 400).toBuffer();
  const sm = await sharp(stacked).metadata();
  const orgOut = path.join(WEB, 'pufo-org-logo.png');
  await sharp({ create: { width: 512, height: 512, channels: 4, background: '#FFFFFF' } })
    .composite([{ input: stacked, left: (512 - sm.width) >> 1, top: (512 - sm.height) >> 1 }]).png().toFile(orgOut);
  log(orgOut, '512×512');

  // Icons: browser tab (rounded), iOS home screen (square), Android/PWA (symbol inside the 80% safe zone)
  await icon(t['pufo-symbol'].svg, 512, path.join(APP, 'icon.png'), { radius: 112 });
  await icon(t['pufo-symbol'].svg, 180, path.join(APP, 'apple-icon.png'));
  await icon(t['pufo-symbol'].svg, 192, path.join(ICONS, 'icon-192.png'), { fill: 0.56 });
  await icon(t['pufo-symbol'].svg, 512, path.join(ICONS, 'icon-512.png'), { fill: 0.56 });

  // Print PNGs for suppliers who can't take SVG: large enough for 300 dpi at 500+ mm.
  await png('pufo-logo', 6000, path.join(PRINT, 'pufo-logo-print.png'));
  await png('pufo-logo-dark-bg', 6000, path.join(PRINT, 'pufo-logo-dark-bg-print.png'));
  await png('pufo-logo-stacked', 4000, path.join(PRINT, 'pufo-logo-stacked-print.png'));
  await png('pufo-logo-stacked-dark-bg', 4000, path.join(PRINT, 'pufo-logo-stacked-dark-bg-print.png'));
  await png('pufo-symbol', 2400, path.join(PRINT, 'pufo-symbol-print.png'));
  await png('pufo-symbol-dark-bg', 2400, path.join(PRINT, 'pufo-symbol-dark-bg-print.png'));
})();
