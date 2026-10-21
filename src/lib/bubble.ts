/**
 * Speech-bubble geometry: the pill and its tail as ONE closed vector path, sized to the text.
 *
 * Every call-out on the site, in the Instagram posts and in the exported design files uses
 * this shape, so there is no separate tail, no seam and nothing to come apart when the
 * bubble is rotated, scaled or copied into a design tool.
 *
 * Units: the font size is 100, so 100 units = 1em. The site renders the SVG at `${w / 100}em`,
 * which makes the bubble scale with whatever CSS font-size it's given.
 * The Python generators (scripts/make_instagram.py) port this function; keep them in step.
 */
import metrics from './syne-metrics.json' with { type: 'json' };

export type Tail = 'left' | 'right';

const FONT = 100;
const LETTER_SPACING = -3; // -0.03em, as in the brand type setting
const PAD_X = 90;
const HEIGHT = 190; // text line + vertical padding
const TAIL_HEIGHT = 78;
const TAIL_BASE = 62;

/** Width of `text` in Syne ExtraBold at FONT size (kerning ignored; the padding absorbs it). */
export function textWidth(text: string) {
  const advance = metrics.advance as Record<string, number>;
  const chars = [...text];
  const sum = chars.reduce((total, ch) => total + (advance[ch] ?? 0.62) * FONT, 0);
  return sum + LETTER_SPACING * Math.max(chars.length - 1, 0);
}

export function bubbleGeometry(text: string, tail: Tail = 'left') {
  const w = Math.round(textWidth(text) + PAD_X * 2);
  const h = HEIGHT;
  const r = h / 2;
  // The tail sits on the bottom edge, away from the rounded end, and leans outwards.
  const a = Math.max(r * 0.95, w * 0.2);
  const b = a + TAIL_BASE;
  const tipX = a - TAIL_BASE * 0.35;
  const tipY = h + TAIL_HEIGHT;
  const f = (n: number) => (tail === 'left' ? n : w - n); // mirror for a right-hand tail
  const n = (v: number) => Math.round(v * 10) / 10;
  const d = [
    `M${n(r)} 0H${n(w - r)}`,
    `A${n(r)} ${n(r)} 0 0 1 ${n(w - r)} ${h}`,
    ...(tail === 'left'
      ? [`H${n(f(b))}`, `Q${n(f(b - TAIL_BASE * 0.15))} ${n(h + TAIL_HEIGHT * 0.5)} ${n(f(tipX))} ${n(tipY)}`, `Q${n(f(a + TAIL_BASE * 0.05))} ${n(h + TAIL_HEIGHT * 0.45)} ${n(f(a))} ${h}`]
      : [`H${n(f(a))}`, `Q${n(f(a + TAIL_BASE * 0.05))} ${n(h + TAIL_HEIGHT * 0.45)} ${n(f(tipX))} ${n(tipY)}`, `Q${n(f(b - TAIL_BASE * 0.15))} ${n(h + TAIL_HEIGHT * 0.5)} ${n(f(b))} ${h}`]),
    `H${n(r)}`,
    `A${n(r)} ${n(r)} 0 0 1 ${n(r)} 0Z`
  ].join('');
  // Optical centre for mostly-lowercase Syne: baseline sits half an x-height below the middle.
  const baseline = n(h / 2 + (metrics.xHeight * FONT) / 2);
  return { d, width: w, height: tipY, bodyHeight: h, baseline, fontSize: FONT, letterSpacing: LETTER_SPACING };
}
