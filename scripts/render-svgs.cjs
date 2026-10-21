/**
 * Renders the Instagram SVG masters (design/instagram/*.svg) to the PNGs you post,
 * and rebuilds grid-preview.png (3:4 crops in the suggested order, as the profile shows them).
 *
 *   node scripts/render-svgs.cjs        (run after scripts/make_instagram.py)
 */
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const DIR = path.resolve(__dirname, '../design/instagram');
const ORDER = ['01-meet-the-gang', '04-meet-drop', '02-meet-wiggle', '05-meet-bubbles', '03-meet-peek', '07-meet-robo', '06-meet-starry', '08-meet-noodle'];

(async () => {
  const svgs = fs.readdirSync(DIR).filter((f) => /^\d\d-.*\.svg$/.test(f)).sort();
  for (const file of svgs) {
    const out = path.join(DIR, file.replace(/\.svg$/, '.png'));
    const info = await sharp(path.join(DIR, file)).png({ compressionLevel: 9 }).toFile(out);
    console.log(`design/instagram/${path.basename(out)}`, `${info.width}×${info.height}`);
  }
  // Profile grid: posts are cropped to 3:4 (1012 × 1350 from the centre of 1080 × 1350).
  const tw = 330, th = Math.round((330 * 1350) / 1012), gap = 4;
  const tiles = [];
  for (let i = 0; i < ORDER.length; i++) {
    const input = await sharp(path.join(DIR, `${ORDER[i]}.png`)).extract({ left: 34, top: 0, width: 1012, height: 1350 }).resize(tw, th).toBuffer();
    tiles.push({ input, left: (i % 3) * (tw + gap), top: Math.floor(i / 3) * (th + gap) });
  }
  const rows = Math.ceil(ORDER.length / 3);
  await sharp({ create: { width: 3 * tw + 2 * gap, height: rows * th + (rows - 1) * gap, channels: 4, background: '#FFFFFF' } })
    .composite(tiles).png().toFile(path.join(DIR, 'grid-preview.png'));
  console.log('design/instagram/grid-preview.png');
})();
