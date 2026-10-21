/**
 * Moodboard doodles, second family. Two styles:
 * - "mixed media" marks: flat neon fill + thick ink outline (spiky star, splash, lightbulb, speech bubble)
 * - "teen talk" characters: flat colour tubes and blobs, no outline, with ink line details (curls, sleepy eyes, hands)
 * All decorative and hidden from screen readers.
 */
import type { CSSProperties, ReactNode } from 'react';
import { bubbleGeometry, type Tail } from '../lib/bubble';

type Mark = { color?: string; className?: string; style?: CSSProperties };
const INK = 'var(--ink)';
const svgProps = { 'aria-hidden': true, focusable: false } as const;

/** Irregular spiky star with an offset ink shadow, like the stars in the mixed-media doodles. */
export function SpikyStar({ color = 'var(--lime)', className = '', style }: Mark) {
  const outer = [44, 38, 46, 36, 42, 40, 45];
  const pts = outer.flatMap((r, i) => {
    const a = (i / outer.length) * Math.PI * 2 - Math.PI / 2;
    const b = a + Math.PI / outer.length;
    return [[50 + Math.cos(a) * r, 50 + Math.sin(a) * r], [50 + Math.cos(b) * 15, 50 + Math.sin(b) * 15]];
  });
  const d = 'M' + pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + 'Z';
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="-4 -4 112 112" {...svgProps}>
      <path d={d} fill={INK} transform="translate(5 5)" />
      <path d={d} fill={color} stroke={INK} strokeWidth="4" strokeLinejoin="round" />
    </svg>
  );
}

/** Paint splash: tapered brush flicks and droplets in ink outline, with one white flick (mixed-media style). */
export function Splash({ color = 'var(--lime)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 200 150" {...svgProps}>
      <g stroke={INK} strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
        <path fill={color} d="M18 136C24 76 84 26 176 18 116 36 74 76 58 132c-8 14-30 16-40 4Z" />
        <path fill={color} d="M66 84c20-30 58-50 108-48-40 8-70 28-88 54-6 8-22 4-20-6Z" />
        <path fill="#fff" d="M98 118c22-24 56-36 94-30-34 6-62 20-80 40-6 6-18 0-14-10Z" />
        <path fill={color} d="M150 58c10-6 24-6 32 0-10 2-20 6-26 12-4-2-8-8-6-12Z" />
        <path fill={color} d="M40 58c-4-10 2-20 10-18 6 2 4 12-2 16-3 2-6 3-8 2Z" />
        <circle fill={color} cx="128" cy="104" r="6" />
        <circle fill="#fff" cx="76" cy="46" r="5" />
        <circle fill={color} cx="186" cy="110" r="4" />
      </g>
      <path d="M34 118C44 88 70 62 104 44" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Lightbulb, yellow glass, ink outline and rays. */
export function Lightbulb({ color = 'var(--yellow)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 100 110" fill="none" {...svgProps}>
      <g stroke={INK} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M50 22C32 22 24 38 30 52c4 8 10 12 10 22h20c0-10 6-14 10-22 6-14-2-30-20-30Z" fill={color} />
        <path d="M42 51l4-8 4 8 4-8 4 8M50 51v23" />
        <path d="M40 80h20M42 87h16M46 94h8" />
        <path d="M50 6v8M22 16l6 6M78 16l-6 6M10 42h8M82 42h8" />
      </g>
    </svg>
  );
}

/** Hand-drawn arrow with a loop in it. Points right by default; rotate with CSS. */
export function CurlyArrow({ color = INK, className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 120 70" fill="none" {...svgProps}>
      <path d="M6 52C24 58 44 50 50 34c5-14-10-22-16-10s8 26 30 26c20 0 36-12 48-26M112 24l-14 1M112 24l-3 13" stroke={color} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Three short "ta-da" strokes. */
export function Emphasis({ color = INK, className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 60 40" fill="none" {...svgProps}>
      <path d="M8 34 4 14M26 30l2-24M42 34l12-16" stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/** A little patch of grid paper. */
export function GridPatch({ color = 'var(--yellow)', className = '', style }: Mark) {
  const lines = [0, 8, 16, 24, 32, 40];
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="-1 -1 42 42" fill="none" {...svgProps}>
      {lines.map((v) => <path key={`h${v}`} d={`M0 ${v}H40`} stroke={color} strokeWidth="1.2" />)}
      {lines.map((v) => <path key={`v${v}`} d={`M${v} 0V40`} stroke={color} strokeWidth="1.2" />)}
    </svg>
  );
}

/**
 * Speech bubble: pill and tail are ONE vector outline sized to the text (src/lib/bubble.ts),
 * so it can't split apart when rotated or scaled. Sized in em: set font-size to resize it.
 * Decorative, so hidden from screen readers.
 */
export function SpeechBubble({ children, color = 'var(--lime)', tail = 'left', className = '', style }: Mark & { children: string; tail?: Tail }) {
  const b = bubbleGeometry(children, tail);
  return (
    <svg className={`doodle speech-bubble speech-bubble-${tail} ${className}`} viewBox={`0 0 ${b.width} ${b.height}`}
      style={{ ...style, width: `${b.width / b.fontSize}em`, height: `${b.height / b.fontSize}em`, overflow: 'visible' }} {...svgProps}>
      <path d={b.d} fill={color} stroke={INK} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      <text x={b.width / 2} y={b.baseline} textAnchor="middle" fontSize={b.fontSize} letterSpacing={b.letterSpacing}
        style={{ fontFamily: 'var(--ff-display)', fontWeight: 800 }} fill={INK}>{children}</text>
    </svg>
  );
}

/** Loose hand-drawn loop around a word. */
export function CircleWord({ children, color = 'var(--violet)' }: { children: ReactNode; color?: string }) {
  return (
    <span className="circle-word">
      {children}
      <svg className="circle-word-line" viewBox="0 0 200 60" preserveAspectRatio="none" fill="none" {...svgProps}>
        <path d="M22 50C4 42 6 16 40 9 86 0 170 2 190 20c16 16-10 32-60 36C74 60 18 54 12 36 8 22 40 10 80 8" stroke={color} strokeWidth="3.5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}

/** Wiggle: a flat worm with a round head, curly hair, sleepy face and a little waving hand (teen talk). */
export function Wiggle({ color = 'var(--green)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="-20 0 240 260" fill="none" {...svgProps}>
      <path d="M-10 250C40 250 120 240 120 196s-90-36-90-80 60-44 84-70" stroke={color} strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="126" cy="48" r="32" fill={color} />
      {/* arm reaching out, three-finger hand */}
      <path d="M44 132C24 124 12 112 8 96" stroke={color} strokeWidth="15" strokeLinecap="round" />
      <circle cx="8" cy="88" r="11" fill={color} />
      <path d="M-1 82c-3-6 1-11 5-9M6 78c0-7 7-8 8-3M14 81c3-5 9-3 7 3" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      {/* sleepy face */}
      <path d="M108 44c4 4 10 4 14 0M134 44c4 4 10 4 14 0" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M121 60c4 5 11 5 14 0" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="104" cy="56" r="5" fill="var(--pink)" opacity=".55" />
      <circle cx="152" cy="56" r="5" fill="var(--pink)" opacity=".55" />
      {/* curly hair */}
      <path d="M104 20c-8-4-6-14 2-12 6 2 2 10-2 8M122 12c-6-6 0-14 7-10 5 3 0 10-4 7M142 18c-4-8 4-14 10-8 4 5-3 10-6 6" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Blob: a flat creature peeking in, one heavy-lidded eye and a waving hand (teen talk's purple friend). */
export function PeekBlob({ color = 'var(--violet)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 200 170" fill="none" {...svgProps}>
      <path d="M0 170V70C0 30 30 8 70 8c46 0 80 30 84 76 2 30-6 60-20 86Z" fill={color} />
      {/* arm */}
      <path d="M130 110c20-8 36-26 44-50" stroke={color} strokeWidth="22" strokeLinecap="round" />
      <path d="M166 46c2-10 12-12 14-4M178 50c6-8 14-4 12 4M184 64c8-2 12 6 6 10" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {/* eye with a heavy lid */}
      <ellipse cx="78" cy="78" rx="24" ry="17" fill="#fff" />
      <path d="M54 76c8-10 40-10 48 0" fill={color} />
      <path d="M52 76c10-4 40-4 52 0" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <circle cx="84" cy="84" r="7" fill={INK} />
      <path d="M58 96c12 6 30 6 42 0" stroke={INK} strokeWidth="2.5" strokeLinecap="round" opacity=".5" />
      {/* curly hair */}
      <path d="M40 24c-8-6-4-16 4-14 6 2 2 10-3 8M60 14c-6-8 2-16 9-11 5 4-1 11-5 8M82 12c-2-9 8-13 12-6 3 6-5 9-7 5M104 18c0-9 10-10 12-3 1 6-7 7-8 3" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** Shared sleepy face: closed-eye arcs, small smile, pink cheeks. Centred on (cx, cy), `s` scales it. */
function SleepyFace({ cx, cy, s = 1 }: { cx: number; cy: number; s?: number }) {
  return (
    <g transform={`translate(${cx} ${cy}) scale(${s})`}>
      <path d="M-17 -2c3 4 9 4 12 0M5 -2c3 4 9 4 12 0M-5 9c3 4 8 4 11 0" stroke={INK} strokeWidth="3" strokeLinecap="round" fill="none" />
      <circle cx="-20" cy="7" r="4.5" fill="var(--pink)" opacity=".55" />
      <circle cx="20" cy="7" r="4.5" fill="var(--pink)" opacity=".55" />
    </g>
  );
}

/** Drop: a water droplet with a sleepy face and two little arms, one waving. */
export function Droplet({ color = 'var(--cyan)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="-6 0 146 156" fill="none" {...svgProps}>
      <path d="M8 118C2 112 0 104 4 96" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <path d="M-1 94c-3-6 1-10 5-8M4 90c1-6 7-6 7-1" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M112 108c10-6 16-18 16-30" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <path d="M122 72c-2-7 4-11 8-7M130 70c3-6 9-4 8 2M134 78c6-2 9 4 4 7" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M64 6C64 6 112 62 112 100c0 30-22 50-48 50S16 130 16 100C16 62 64 6 64 6Z" fill={color} />
      <path d="M44 62c-7 12-10 24-9 36" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      <SleepyFace cx={66} cy={104} />
    </svg>
  );
}

/** Bubbles: a cluster of bubbles; the big one has a face. */
export function BubbleBuddy({ color = 'var(--cyan-soft)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 150 130" fill="none" {...svgProps}>
      <circle cx="62" cy="76" r="46" fill={color} />
      <circle cx="122" cy="34" r="20" fill={color} />
      <circle cx="126" cy="98" r="12" fill={color} />
      <circle cx="18" cy="24" r="9" fill={color} />
      <path d="M34 54c6-10 16-16 26-18M110 26c3-5 8-8 13-8" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      <SleepyFace cx={62} cy={82} s={1.1} />
    </svg>
  );
}

/** Noodle: hangs down over a block's top edge and looks at you (teen talk's hanging snake). Place with top: 0. */
export function Noodle({ color = 'var(--lime)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 150 190" fill="none" {...svgProps}>
      <path d="M40 -10C40 56 118 44 118 100c0 28-18 40-36 40" stroke={color} strokeWidth="32" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="74" cy="142" r="28" fill={color} />
      {/* awake face: round eyes looking sideways */}
      <circle cx="62" cy="138" r="7" fill="#fff" />
      <circle cx="86" cy="138" r="7" fill="#fff" />
      <circle cx="60" cy="139" r="3.5" fill={INK} />
      <circle cx="84" cy="139" r="3.5" fill={INK} />
      <path d="M66 154c4 3 9 3 12 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <path d="M50 118c-6-6-2-14 5-11M64 112c-3-8 5-12 9-6M82 114c1-8 10-8 10-1" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

/** Starry: a chunky rounded star with a sleepy face. */
export function Starry({ color = 'var(--yellow)', className = '', style }: Mark) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const r = i % 2 ? 26 : 56;
    return `${(64 + Math.cos(a) * r).toFixed(1)} ${(66 + Math.sin(a) * r).toFixed(1)}`;
  });
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 128 128" fill="none" {...svgProps}>
      <path d={`M${pts.join('L')}Z`} fill={color} stroke={color} strokeWidth="14" strokeLinejoin="round" />
      <SleepyFace cx={64} cy={70} s={0.9} />
      <path d="M100 18l4-8M110 26l8-3M92 12l1-8" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/** A character with a speech bubble, centred, for empty states and small moments. */
export function MascotSays({ mascot, children, bubble = 'var(--lime)' }: { mascot: ReactNode; children: string; bubble?: string }) {
  return (
    <div className="mascot-says" aria-hidden="true">
      {mascot}
      <SpeechBubble color={bubble}>{children}</SpeechBubble>
    </div>
  );
}

/** Robo: a chunky little robot with an antenna, round eyes and one waving arm (3D-printed robots). */
export function RoboBuddy({ color = 'var(--lime)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 150 156" fill="none" {...svgProps}>
      <path d="M75 30V12" stroke={INK} strokeWidth="3.5" strokeLinecap="round" />
      <circle cx="75" cy="10" r="8" fill={color} />
      <path d="M100 112c14-4 24-16 26-32" stroke={color} strokeWidth="12" strokeLinecap="round" />
      <path d="M120 76c-2-7 4-11 8-7M128 74c3-6 9-4 8 2M132 82c6-2 9 4 4 7" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M50 112c-10 4-14 14-12 24" stroke={color} strokeWidth="12" strokeLinecap="round" />
      <rect x="46" y="94" width="58" height="50" rx="16" fill={color} />
      <rect x="18" y="48" width="14" height="24" rx="6" fill={color} />
      <rect x="118" y="48" width="14" height="24" rx="6" fill={color} />
      <rect x="26" y="28" width="98" height="66" rx="24" fill={color} />
      <path d="M40 46c3-6 9-9 16-10" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".7" />
      <circle cx="58" cy="58" r="9" fill="#fff" />
      <circle cx="92" cy="58" r="9" fill="#fff" />
      <circle cx="60" cy="59" r="4.5" fill={INK} />
      <circle cx="94" cy="59" r="4.5" fill={INK} />
      <path d="M68 74c4 4 10 4 14 0" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <circle cx="46" cy="72" r="4.5" fill="var(--pink)" opacity=".55" />
      <circle cx="104" cy="72" r="4.5" fill="var(--pink)" opacity=".55" />
      <circle cx="75" cy="118" r="8" stroke={INK} strokeWidth="3" />
      <path d="M75 114v4" stroke={INK} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
