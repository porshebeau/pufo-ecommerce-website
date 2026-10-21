"""Shared helpers for PUFO's vector print and social files: brand fonts as outlines, the blob and the sparkle.

Used by print/build_letterhead.py and scripts/make_instagram.py (needs: fonttools).
"""
import re
from pathlib import Path

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
DOODLES = ROOT / 'design' / 'doodles'   # vector exports from npm run export:doodles
INK, PAPER = '#121014', '#F2F0EA'

FONTS = {
    'syne': ROOT / 'assets/fonts/syne-800.ttf',
    'fraunces': ROOT / 'assets/fonts/fraunces-300-italic.ttf',
    'dancing': ROOT / 'assets/fonts/dancing-script-700.ttf',
    'dm': ROOT / 'print/fonts/dmsans-400.ttf',
    'dm-sb': ROOT / 'print/fonts/dmsans-600.ttf',
}
_fonts = {k: TTFont(str(v)) for k, v in FONTS.items()}


def text_path(font_key, text, size_mm, tracking_em=0.0):
    """Outline `text` as one SVG path. Origin at the baseline start. Returns (d, width_mm)."""
    font = _fonts[font_key]
    glyphs, cmap = font.getGlyphSet(), font.getBestCmap()
    upm = font['head'].unitsPerEm
    scale = size_mm / upm
    pen = SVGPathPen(glyphs)
    x = 0.0
    for ch in text:
        name = cmap.get(ord(ch))
        if name is None:
            raise ValueError(f'{font_key} has no glyph for {ch!r}')
        # Flip y: font units go up, SVG goes down.
        glyphs[name].draw(TransformPen(pen, (scale, 0, 0, -scale, x, 0)))
        x += glyphs[name].width * scale + tracking_em * size_mm
    return pen.getCommands(), x - tracking_em * size_mm


def blob_path(x, y, w, h):
    """The brand blob: border-radius 67% 33% 41% 59% / 47% 63% 37% 53%, as SVG arcs."""
    tl, tr, br, bl = (0.67 * w, 0.47 * h), (0.33 * w, 0.63 * h), (0.41 * w, 0.37 * h), (0.59 * w, 0.53 * h)
    return (f'M{x + tl[0]:.2f} {y:.2f}'
            f'A{tr[0]:.2f} {tr[1]:.2f} 0 0 1 {x + w:.2f} {y + tr[1]:.2f}'
            f'A{br[0]:.2f} {br[1]:.2f} 0 0 1 {x + w - br[0]:.2f} {y + h:.2f}'
            f'A{bl[0]:.2f} {bl[1]:.2f} 0 0 1 {x:.2f} {y + h - bl[1]:.2f}'
            f'A{tl[0]:.2f} {tl[1]:.2f} 0 0 1 {x + tl[0]:.2f} {y:.2f}Z')


def sparkle(cx, cy, r):
    """Four-point sparkle from src/components/Doodles.tsx, centred at (cx, cy)."""
    s = r / 12
    tokens = re.findall(r'[MCZ]|-?\d+\.?\d*', 'M12 0C13 8 16 11 24 12 16 13 13 16 12 24 11 16 8 13 0 12 8 11 11 8 12 0Z')
    res, i = [], 0
    while i < len(tokens):
        t = tokens[i]
        if t in 'MCZ':
            res.append(t); i += 1
        else:
            px, py = float(tokens[i]), float(tokens[i + 1])
            res.append(f'{cx + (px - 12) * s:.2f} {cy + (py - 12) * s:.2f}'); i += 2
    return ' '.join(res)
