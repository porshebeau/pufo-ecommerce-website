/**
 * Exports every PUFO character and doodle as a standalone SVG for design tools
 * (Figma, Illustrator, Affinity, Canva), rendered from the same components the site uses.
 *
 *   npx tsx scripts/export-doodles.tsx
 *
 * Output: design/doodles/<name>.svg, design/doodles/colours/<name>-<colour>.svg for the
 * characters, and design/doodles/pufo-doodle-sheet.svg with everything on one artboard.
 */
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  BubbleBuddy, CircleWord, CurlyArrow, Droplet, Emphasis, GridPatch, Lightbulb, Noodle, PeekBlob, SpikyStar, Splash,
  RoboBuddy, Starry, Wiggle
} from '../src/components/Characters.tsx';
import { Burst, Scribble, Sparkle, SquiggleRibbon } from '../src/components/Doodles.tsx';
import { bubbleGeometry, type Tail } from '../src/lib/bubble.ts';
import CanvasKitInit, { type Path } from 'canvaskit-wasm/full';

const ck = await CanvasKitInit();

// Same values as :root in src/app/globals.css.
const PALETTE: Record<string, string> = {
  paper: '#F2F0EA', beige: '#F5E6C4', grey: '#E2E0DA', ink: '#121014', lime: '#B7F013', green: '#1DB256', yellow: '#FFE02E',
  orange: '#FF8A1F', coral: '#F4745A', pink: '#FF2E93', bubblegum: '#F48FD6', violet: '#6D3DEB', blue: '#3348FF', cyan: '#1ED4EC',
  'lime-soft': '#E3FA9E', 'pink-soft': '#FFC6E2', 'yellow-soft': '#FFF3A3', 'cyan-soft': '#B5F0F8', 'violet-soft': '#D8CBFF', 'coral-soft': '#FCCABB'
};

const OUT = path.resolve(import.meta.dirname, '../design/doodles');

/** Turn component markup into a clean, self-contained SVG file. */
function toFile(markup: string, viewBoxOverride?: string, longSide = 512) {
  let svg = markup
    .replace(/<span class="scribble">.*?(<svg)/s, '$1').replace(/<\/svg><\/span>$/, '</svg>')     // unwrap Scribble
    .replace(/<span class="circle-word">.*?(<svg)/s, '$1')                                        // unwrap CircleWord
    .replace(/ (class|style|aria-hidden|focusable|pathLength|vector-effect)="[^"]*"/g, '')
    .replace(/preserveAspectRatio="[^"]*"/g, 'preserveAspectRatio="xMidYMid meet"')
    .replace(/var\(--([a-z-]+)\)/g, (_, name: string) => {
      const hex = PALETTE[name];
      if (!hex) throw new Error(`No hex for --${name}`);
      return hex;
    });
  // Design tools can lose attributes inherited from the root <svg> when you ungroup, so give every
  // shape its own fill: stroke-only paths would otherwise turn into solid black blobs.
  const rootFill = svg.match(/^<svg[^>]*?\sfill="([^"]+)"/)?.[1];
  if (rootFill) svg = svg.replace(/<(path|circle|ellipse|rect)(?![^>]*\sfill=)/g, `<$1 fill="${rootFill}"`);
  if (viewBoxOverride) svg = svg.replace(/viewBox="[^"]+"/, `viewBox="${viewBoxOverride}"`);
  const vb = svg.match(/viewBox="([^"]+)"/)![1].split(/\s+/).map(Number);
  const [, , w, h] = vb;
  const scale = longSide / Math.max(w, h);
  svg = svg.replace('<svg', `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(w * scale)}" height="${Math.round(h * scale)}"`);
  if (/var\(--|class=/.test(svg)) throw new Error('Unresolved web-only attribute left in SVG');
  return { svg: `<?xml version="1.0" encoding="UTF-8"?>\n${svg}\n`, viewBox: vb };
}

const attr = (el: string, name: string) => el.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The area a top-level shape paints (fill and stroke together), or null for groups and unknown shapes. */
function paintedArea(el: string): Path | null {
  const tag = el.match(/^<(\w+)/)![1];
  let geometry: Path | null = null;
  const b = new ck.PathBuilder();
  if (tag === 'path') geometry = ck.Path.MakeFromSVGString(attr(el, 'd')!);
  else if (tag === 'circle') {
    const [cx, cy, r] = ['cx', 'cy', 'r'].map((n) => Number(attr(el, n) ?? 0));
    geometry = b.addCircle(cx, cy, r).detach();
  } else if (tag === 'ellipse') {
    const [cx, cy, rx, ry] = ['cx', 'cy', 'rx', 'ry'].map((n) => Number(attr(el, n) ?? 0));
    geometry = b.addOval(ck.LTRBRect(cx - rx, cy - ry, cx + rx, cy + ry)).detach();
  } else if (tag === 'rect') {
    const [x, y, w, h] = ['x', 'y', 'width', 'height'].map((n) => Number(attr(el, n) ?? 0));
    const rx = Number(attr(el, 'rx') ?? attr(el, 'ry') ?? 0), ry = Number(attr(el, 'ry') ?? rx);
    const rect = ck.LTRBRect(x, y, x + w, y + h);
    geometry = (rx || ry ? b.addRRect(ck.RRectXY(rect, rx, ry)) : b.addRect(rect)).detach();
  }
  b.delete();
  if (!geometry) return null;

  let area: Path | null = null;
  const fill = attr(el, 'fill');
  if (fill && fill !== 'none') area = geometry.copy();
  const stroke = attr(el, 'stroke');
  if (stroke && stroke !== 'none') {
    const cap = { round: ck.StrokeCap.Round, square: ck.StrokeCap.Square }[attr(el, 'stroke-linecap') ?? ''] ?? ck.StrokeCap.Butt;
    const join = { round: ck.StrokeJoin.Round, bevel: ck.StrokeJoin.Bevel }[attr(el, 'stroke-linejoin') ?? ''] ?? ck.StrokeJoin.Miter;
    const outline = geometry.makeStroked({ width: Number(attr(el, 'stroke-width') ?? 1), cap, join, miter_limit: 4 });
    if (outline) area = area ? ck.Path.MakeFromOp(area, outline, ck.PathOp.Union) : outline;
  }
  geometry.delete();
  return area;
}

/**
 * Characters are drawn for the web with thick round strokes (Wiggle's and Noodle's bodies, the arms)
 * plus separate circles for heads and hands. In a design tool those strokes don't respond to a fill
 * change, so the body could not be recoloured. Here every body-coloured shape is outlined and merged
 * into ONE filled path, drawn where the first body shape was. A shape only moves down the stack past
 * shapes it doesn't touch, so details layered on top (Peek's eyelid, Robo's eyes) stay separate.
 */
function mergeBody(svg: string) {
  const open = svg.match(/^[\s\S]*?<svg[^>]*>/)![0];
  const inner = svg.slice(open.length).replace(/<\/svg>\s*$/, '');
  const els = inner.match(/<g[\s>][\s\S]*?<\/g>|<(path|circle|ellipse|rect)\b[^>]*?(\/>|><\/\1>)/g) ?? [];
  if (els.join('') !== inner) throw new Error('mergeBody: unexpected SVG structure');

  const colourOf = (el: string) => {
    if (/^<g/.test(el) || attr(el, 'opacity') || attr(el, 'transform')) return null;
    const paints = [attr(el, 'fill'), attr(el, 'stroke')].filter((c) => c && c !== 'none');
    return paints.length && paints.every((c) => c === paints[0]) ? paints[0]! : null;
  };
  const anchor = els.findIndex((el) => { const c = colourOf(el); return c && c !== PALETTE.ink && c.toLowerCase() !== '#fff'; });
  if (anchor < 0) return svg;
  const body = colourOf(els[anchor])!;

  let merged = paintedArea(els[anchor])!;
  const keep = els.map(() => true);
  for (let j = anchor + 1; j < els.length; j++) {
    if (colourOf(els[j]) !== body) continue;
    const area = paintedArea(els[j]);
    if (!area) continue;
    const blocked = els.slice(anchor + 1, j).some((between, k) => {
      if (!keep[anchor + 1 + k]) return false;
      const other = paintedArea(between);
      if (!other) return true;                      // a group: can't tell, so don't move past it
      const overlap = ck.Path.MakeFromOp(area, other, ck.PathOp.Intersect);
      return overlap ? !overlap.isEmpty() : true;
    });
    if (blocked) continue;
    merged = ck.Path.MakeFromOp(merged, area, ck.PathOp.Union)!;
    keep[j] = false;
  }
  const rule = merged.getFillType() === ck.FillType.EvenOdd ? ' fill-rule="evenodd"' : '';
  els[anchor] = `<path d="${merged.toSVGString()}" fill="${body}"${rule}></path>`;
  return open + els.filter((_, i) => keep[i]).join('') + '</svg>\n';
}

// Speech bubbles are HTML on the site; for design they are pure vector shapes you add your own text to.
// Empty speech bubbles for designers: ONE closed path (pill + tail), from the same geometry as the
// site (src/lib/bubble.ts), so nothing separates when scaled or rotated. Three widths per tail.
function bubble(tail: Tail, fill: string, sample: string) {
  const b = bubbleGeometry(sample, tail);
  const pad = 6; // room for the outline
  return `<svg viewBox="${-pad} ${-pad} ${b.width + pad * 2} ${b.height + pad * 2}" fill="none">`
    + `<path d="${b.d}" fill="${fill}" stroke="${PALETTE.ink}" stroke-width="7" stroke-linejoin="round"/></svg>`;
}
const BUBBLE_SIZES = { s: 'hehe', m: 'hello, you!', l: 'proud of you, really!' } as const;

type Piece = { name: string; group: 'characters' | 'marks'; el?: ReactElement; raw?: string; viewBox?: string };
const pieces: Piece[] = [
  { name: 'wiggle', group: 'characters', el: <Wiggle /> },
  { name: 'peek', group: 'characters', el: <PeekBlob /> },
  { name: 'drop', group: 'characters', el: <Droplet /> },
  { name: 'bubbles', group: 'characters', el: <BubbleBuddy /> },
  { name: 'starry', group: 'characters', el: <Starry /> },
  { name: 'robo', group: 'characters', el: <RoboBuddy /> },
  { name: 'noodle', group: 'characters', el: <Noodle /> },
  { name: 'spiky-star', group: 'marks', el: <SpikyStar /> },
  { name: 'splash', group: 'marks', el: <Splash /> },
  { name: 'lightbulb', group: 'marks', el: <Lightbulb /> },
  { name: 'curly-arrow', group: 'marks', el: <CurlyArrow /> },
  { name: 'emphasis', group: 'marks', el: <Emphasis /> },
  { name: 'grid-patch', group: 'marks', el: <GridPatch /> },
  { name: 'ribbon', group: 'marks', el: <SquiggleRibbon />, viewBox: '-66 64 1332 322' },
  { name: 'sparkle', group: 'marks', el: <Sparkle /> },
  { name: 'sunburst', group: 'marks', el: <Burst color={PALETTE.pink} /> },
  { name: 'scribble-underline', group: 'marks', el: <Scribble>x</Scribble> },
  { name: 'word-circle', group: 'marks', el: <CircleWord>x</CircleWord> },
  { name: 'speech-bubble-left', group: 'marks', raw: bubble('left', PALETTE.lime, BUBBLE_SIZES.m) },
  { name: 'speech-bubble-right', group: 'marks', raw: bubble('right', PALETTE.pink, BUBBLE_SIZES.m) },
  ...(['s', 'l'] as const).flatMap((size) => (['left', 'right'] as const).map((tail) => (
    { name: `speech-bubble-${tail}-${size === 's' ? 'short' : 'long'}`, group: 'marks' as const, raw: bubble(tail, tail === 'left' ? PALETTE.lime : PALETTE.pink, BUBBLE_SIZES[size]) }
  ))),
];

// Every character in every bright, so designers can drop in the right colour without recolouring.
const CHARACTER_COLOURS = ['lime', 'green', 'yellow', 'orange', 'coral', 'pink', 'bubblegum', 'violet', 'blue', 'cyan', 'paper'];
const characterComponents: Record<string, (p: { color: string }) => ReactElement> = {
  wiggle: (p) => <Wiggle {...p} />, peek: (p) => <PeekBlob {...p} />, drop: (p) => <Droplet {...p} />,
  bubbles: (p) => <BubbleBuddy {...p} />, starry: (p) => <Starry {...p} />, robo: (p) => <RoboBuddy {...p} />, noodle: (p) => <Noodle {...p} />
};

// Clear only previously exported SVGs; hand-written files such as README.md stay.
mkdirSync(path.join(OUT, 'colours'), { recursive: true });
for (const dir of [OUT, path.join(OUT, 'colours')]) {
  for (const f of readdirSync(dir)) if (f.endsWith('.svg')) rmSync(path.join(dir, f));
}

const rendered: { name: string; group: string; body: string; viewBox: number[] }[] = [];
for (const piece of pieces) {
  const file = toFile(piece.raw ?? renderToStaticMarkup(piece.el!), piece.viewBox);
  const svg = piece.group === 'characters' ? mergeBody(file.svg) : file.svg, viewBox = file.viewBox;
  writeFileSync(path.join(OUT, `${piece.name}.svg`), svg);
  rendered.push({ name: piece.name, group: piece.group, viewBox, body: svg.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '') });
}
let variants = 0;
for (const [name, make] of Object.entries(characterComponents)) {
  for (const colour of CHARACTER_COLOURS) {
    writeFileSync(path.join(OUT, 'colours', `${name}-${colour}.svg`), mergeBody(toFile(renderToStaticMarkup(make({ color: `var(--${colour})` }))).svg));
    variants++;
  }
}

// One artboard with everything, laid out in labelled cells: import this once and ungroup.
const CELL = 220, PAD = 24, COLS = 5;
const cells = rendered.map((r, i) => {
  const [vx, vy, vw, vh] = r.viewBox;
  const s = (CELL - 2 * PAD) / Math.max(vw, vh);
  const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * (CELL + 28);
  const ox = x + PAD + ((CELL - 2 * PAD) - vw * s) / 2, oy = y + PAD + ((CELL - 2 * PAD) - vh * s) / 2;
  return `<g id="${r.name}"><rect x="${x + 6}" y="${y + 6}" width="${CELL - 12}" height="${CELL - 12}" rx="20" fill="${PALETTE.paper}"/>`
    + `<g transform="translate(${ox.toFixed(1)} ${oy.toFixed(1)}) scale(${s.toFixed(4)}) translate(${-vx} ${-vy})">${r.body}</g>`
    + `<text x="${x + CELL / 2}" y="${y + CELL + 12}" text-anchor="middle" font-family="DM Sans, Arial, sans-serif" font-size="14" fill="${PALETTE.ink}">${r.name}</text></g>`;
});
const rows = Math.ceil(rendered.length / COLS);
writeFileSync(path.join(OUT, 'pufo-doodle-sheet.svg'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" width="${COLS * CELL}" height="${rows * (CELL + 28)}" viewBox="0 0 ${COLS * CELL} ${rows * (CELL + 28)}">\n`
  + `<rect width="100%" height="100%" fill="#FFFFFF"/>\n${cells.join('\n')}\n</svg>\n`);

console.log(`Exported ${rendered.length} pieces, ${variants} colour variants and pufo-doodle-sheet.svg to design/doodles/`);
