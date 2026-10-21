/**
 * Hand-drawn doodle marks from the brand moodboard: looping ribbons, sparkles,
 * scribbled stars and underlines. All decorative, so hidden from screen readers.
 * Colours come from `color` (any CSS colour, usually a palette var).
 */
import type { CSSProperties, ReactNode } from 'react';

type Mark = { color?: string; className?: string; style?: CSSProperties };

/** A thick ribbon that loops back on itself, like the squiggle campaigns. Draws itself in once. */
export function SquiggleRibbon({ color = 'var(--violet)', className = '', style }: Mark) {
  return (
    <svg className={`doodle doodle-ribbon ${className}`} style={style} viewBox="0 0 1200 420" fill="none" aria-hidden="true" focusable="false" preserveAspectRatio="xMidYMid slice">
      <path
        pathLength={1}
        d="M-40 330 C 90 360 170 250 250 230 C 340 208 380 300 320 330 C 260 360 230 250 310 180 C 400 100 520 170 560 250 C 600 330 700 330 720 250 C 740 170 660 130 640 190 C 620 250 720 300 820 250 C 930 195 960 90 1060 110 C 1140 126 1150 210 1240 190"
        stroke={color}
        strokeWidth="44"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** Four-point sparkle. */
export function Sparkle({ color = 'var(--ink)', className = '', style }: Mark) {
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z" fill={color} />
    </svg>
  );
}

/** Sunburst of short strokes. */
export function Burst({ color = 'var(--ink)', className = '', style }: Mark) {
  const rays = Array.from({ length: 14 }, (_, i) => {
    const a = (i / 14) * Math.PI * 2;
    const inner = i % 2 ? 14 : 11;
    return `M${(32 + Math.cos(a) * inner).toFixed(1)} ${(32 + Math.sin(a) * inner).toFixed(1)}L${(32 + Math.cos(a) * 29).toFixed(1)} ${(32 + Math.sin(a) * 29).toFixed(1)}`;
  });
  return (
    <svg className={`doodle ${className}`} style={style} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
      <path d={rays.join('')} stroke={color} strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

/** Wraps a word with a hand-scribbled underline beneath it. */
export function Scribble({ children, color = 'var(--pink)' }: { children: ReactNode; color?: string }) {
  return (
    <span className="scribble">
      {children}
      <svg className="scribble-line" viewBox="0 0 200 20" preserveAspectRatio="none" fill="none" aria-hidden="true" focusable="false">
        <path d="M3 13C40 5 78 15 116 8S178 12 197 6M20 17C70 11 130 16 180 12" stroke={color} strokeWidth="5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </span>
  );
}
