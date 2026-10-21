"""Instagram "meet the characters" posts as true vector masters.

For every post this writes design/instagram/<name>.svg: text converted to outlines (brand fonts),
characters and doodles as live vector shapes, speech bubbles as ONE continuous outline
(pill + tail, no seam). Open these in Figma/Illustrator and nothing comes apart.
Nothing is raster: the PUFO logo is the official vector artwork (public/brand/*.svg).

    python scripts/make_instagram.py        (needs: fonttools)  → the .svg masters
    node scripts/render-svgs.cjs            → the .png files to post (rendered from the .svg)
    npm run make:instagram                  → both

1080 × 1350 (4:5 feed). Everything important stays inside the centre 1012 px (the 3:4 grid crop).
"""
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / 'print'))
from brandkit import text_path  # noqa: E402  (fontTools outlines, origin at the baseline start)

OUT = ROOT / 'design' / 'instagram'
DOODLES = ROOT / 'design' / 'doodles'
W, H = 1080, 1350
C = dict(ink='#121014', paper='#F2F0EA', beige='#F5E6C4', lime='#B7F013', green='#1DB256', yellow='#FFE02E', orange='#FF8A1F',
         coral='#F4745A', pink='#FF2E93', bubblegum='#F48FD6', violet='#6D3DEB', blue='#3348FF', cyan='#1ED4EC')


# ---------------------------------------------------------------- shapes
def art(file, left=None, top=None, right=None, bottom=None, width=100, rotate=0, swap=None):
    """An exported doodle/character SVG, inlined as live vector geometry (not an embedded image)."""
    svg = (DOODLES / file).read_text()
    if swap:
        svg = svg.replace(swap[0], swap[1])
    vx, vy, vw, vh = (float(n) for n in re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    body = re.sub(r'^[\s\S]*?<svg[^>]*>', '', svg).replace('</svg>', '').strip()
    s = width / vw
    height = vh * s
    x = W - right - width if right is not None else left
    y = H - bottom - height if bottom is not None else top
    rot = f' rotate({rotate} {x + width / 2:.1f} {y + height / 2:.1f})' if rotate else ''
    return f'<g transform="{rot.strip()}"><g transform="translate({x:.1f} {y:.1f}) scale({s:.5f}) translate({-vx} {-vy})">{body}</g></g>'


def bubble_geometry(text_w, tail):
    """Port of src/lib/bubble.ts in font-size-100 units: one closed path, pill + tail."""
    PAD_X, HEIGHT, TAIL_H, TAIL_BASE = 90, 190, 78, 62
    w, h = round(text_w + PAD_X * 2), HEIGHT
    r = h / 2
    a = max(r * 0.95, w * 0.2)
    b = a + TAIL_BASE
    tip_x, tip_y = a - TAIL_BASE * 0.35, h + TAIL_H
    f = (lambda n: n) if tail == 'left' else (lambda n: w - n)
    n = lambda v: round(v, 1)
    if tail == 'left':
        tail_d = f'H{n(f(b))}Q{n(f(b - TAIL_BASE * .15))} {n(h + TAIL_H * .5)} {n(f(tip_x))} {n(tip_y)}Q{n(f(a + TAIL_BASE * .05))} {n(h + TAIL_H * .45)} {n(f(a))} {h}'
    else:
        tail_d = f'H{n(f(a))}Q{n(f(a + TAIL_BASE * .05))} {n(h + TAIL_H * .45)} {n(f(tip_x))} {n(tip_y)}Q{n(f(b - TAIL_BASE * .15))} {n(h + TAIL_H * .5)} {n(f(b))} {h}'
    d = f'M{n(r)} 0H{n(w - r)}A{n(r)} {n(r)} 0 0 1 {n(w - r)} {h}{tail_d}H{n(r)}A{n(r)} {n(r)} 0 0 1 {n(r)} 0Z'
    return d, w, h


def bubble(text, fill, left=None, top=0, right=None, size=42, tail='left', rotate=0):
    """Speech bubble: one outline, text outlined inside it. `size` is the font size in px."""
    glyphs, tw100 = text_path('syne', text, 100, tracking_em=-0.03)   # measure at 100 units
    d, w, h = bubble_geometry(tw100, tail)
    s = size / 100
    bw = w * s
    x = W - right - bw if right is not None else left
    tx = (w - tw100) / 2
    # Optical centre for Syne: baseline sits a little below the middle.
    baseline = h / 2 + 30
    rot = f'rotate({rotate} {x + bw / 2:.1f} {top + h * s / 2:.1f}) ' if rotate else ''
    return (f'<g transform="{rot}translate({x:.1f} {top:.1f}) scale({s:.4f})">'
            f'<path d="{d}" fill="{fill}" stroke="{C["ink"]}" stroke-width="{5 / s:.2f}" stroke-linejoin="round"/>'
            f'<path transform="translate({tx:.1f} {baseline:.1f})" d="{glyphs}" fill="{C["ink"]}"/></g>')


def words(font, text, size, max_w, tracking=0.0):
    """Greedy word wrap using real glyph widths. Returns a list of lines."""
    lines, cur = [], ''
    for word in text.split(' '):
        trial = f'{cur} {word}'.strip()
        if cur and text_path(font, trial, size, tracking)[1] > max_w:
            lines.append(cur)
            cur = word
        else:
            cur = trial
    return lines + [cur]


def text_block(font, text, size, x, top, max_w, line_h, fill, tracking=0.0, upper=False):
    """Outlined, wrapped text. `top` is the top of the first line box. Returns (svg, height)."""
    text = text.upper() if upper else text
    parts, y = [], top
    for line in words(font, text, size, max_w, tracking):
        d, _ = text_path(font, line, size, tracking)
        baseline = y + line_h * 0.5 + size * 0.34
        parts.append(f'<path transform="translate({x} {baseline:.1f})" d="{d}" fill="{fill}"/>')
        y += line_h
    return ''.join(parts), y - top


def _logo_svg(name):
    """The official vector logo, as a nested <svg> so its own clip paths and defs stay intact."""
    svg = (ROOT / 'public/brand' / f'{name}.svg').read_text()
    vb = re.search(r'viewBox="([^"]+)"', svg).group(1)
    inner = re.sub(r'^[\s\S]*?<svg[^>]*>', '', svg).replace('</svg>', '')
    vw, vh = (float(v) for v in vb.split()[2:])
    return inner, vb, vh / vw


LOGO = {'light': _logo_svg('pufo-logo'), 'dark': _logo_svg('pufo-logo-dark-bg')}


def logo(kind, x, y):
    inner, vb, ratio = LOGO['dark' if kind == 'dark' else 'light']
    w = 220
    h = round(w * ratio, 1)
    mark = lambda lx, ly: f'<svg x="{lx}" y="{ly}" width="{w}" height="{h}" viewBox="{vb}">{inner}</svg>'
    if kind == 'pill':
        return f'<rect x="{x}" y="{y}" width="272" height="{h + 32}" rx="{(h + 32) / 2}" fill="{C["paper"]}"/>' + mark(x + 26, y + 16), 272
    return mark(x, y), w


# ---------------------------------------------------------------- posts
def post(p):
    ink = p['text']
    parts = [f'<rect width="{W}" height="{H}" fill="{p["bg"]}"/>', *p['art']]
    text_w = p.get('text_width', W - 192)
    title_svg, title_h = text_block('syne', p['title'], 118, 96, 0, text_w, 112, ink, tracking=-6 / 118)
    line_svg, line_h = text_block('fraunces', p['line'], 46, 96, 0, min(820, text_w), 56, ink)
    eyebrow_svg, eyebrow_h = text_block('dm-sb', p['eyebrow'], 26, 96, 0, W - 192, 34, ink, tracking=6 / 26, upper=True)
    if p['layout'] == 'text-bottom':
        total = eyebrow_h + 14 + title_h + 22 + line_h
        top = H - 190 - total
        parts += [f'<g transform="translate(0 {top:.1f})">{eyebrow_svg}</g>',
                  f'<g transform="translate(0 {top + eyebrow_h + 14:.1f})">{title_svg}</g>',
                  f'<g transform="translate(0 {top + eyebrow_h + 14 + title_h + 22:.1f})">{line_svg}</g>']
        parts.append(logo(p['logo'], 96, H - 84 - 63 if p['logo'] == 'pill' else H - 84 - 31)[0])
        xo_d, xo_w = text_path('dancing', 'Xo', 84)
        parts.append(f'<path transform="translate({W - 96 - xo_w:.1f} {H - 84})" d="{xo_d}" fill="{ink}"/>')
    else:
        if p.get('logo_left'):
            parts.append(logo(p['logo'], 96, 90)[0])
        else:
            parts.append(f'<g transform="translate(0 76)">{eyebrow_svg}</g>')
            svg, lw = logo(p['logo'], 0, 0)
            parts.append(f'<g transform="translate({W - 96 - lw} {76 if p["logo"] == "pill" else 90})">{svg}</g>')
        parts += [f'<g transform="translate(0 176)">{title_svg}</g>',
                  f'<g transform="translate(0 {176 + title_h + 22:.1f})">{line_svg}</g>']
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">\n'
            f'<title>PUFO · {p["title"]}</title>\n' + '\n'.join(parts) + '\n</svg>\n')


POSTS = [
    dict(file='01-meet-the-gang', bg=C['lime'], text=C['ink'], logo='light', layout='text-top', logo_left=True, text_width=700,
         eyebrow='PUFO & friends', title='Say hi to the gang.', line='Seven little friends. The newest one is a robot.',
         art=[art('colours/noodle-violet.svg', right=80, top=0, width=180),
              art('colours/drop-cyan.svg', left=86, top=720, width=200),
              art('colours/starry-yellow.svg', left=320, top=700, width=210),
              art('colours/bubbles-bubblegum.svg', left=570, top=730, width=240),
              art('colours/robo-pink.svg', left=812, top=770, width=180),
              art('colours/peek-blue.svg', left=-20, bottom=0, width=330),
              art('colours/wiggle-green.svg', right=30, bottom=-8, width=330),
              art('sparkle.svg', left=560, top=690, width=40),
              art('emphasis.svg', left=580, top=1120, width=80),
              bubble('hiii!', C['pink'], left=400, top=1010, rotate=-6)]),
    dict(file='02-meet-wiggle', bg=C['yellow'], text=C['ink'], logo='light', layout='text-top',
         eyebrow='Say hi to', title='Meet Wiggle.', line='Takes the long way round. Always gets there.',
         art=[art('colours/wiggle-green.svg', left=150, bottom=-30, width=660),
              bubble('almost there!', C['lime'], right=90, top=560, rotate=5),
              art('curly-arrow.svg', left=90, top=560, width=190, rotate=20),
              art('sparkle.svg', right=150, top=820, width=56)]),
    dict(file='03-meet-peek', bg=C['pink'], text=C['ink'], logo='pill', layout='text-top',
         eyebrow='Say hi to', title='Meet Peek.', line='Shy for about three seconds. Then: hello!',
         art=[art('colours/peek-violet.svg', left=40, bottom=0, width=740),
              bubble('…hi?', C['lime'], right=110, top=610, rotate=-4, size=52),
              art('emphasis.svg', right=150, top=800, width=100, rotate=30)]),
    dict(file='04-meet-drop', bg=C['violet'], text=C['paper'], logo='pill', layout='text-bottom',
         eyebrow='Say hi to', title='Meet Drop.', line='Keeps the desk plant watered. Mostly.',
         art=[art('colours/drop-cyan.svg', left=330, top=150, width=420),
              bubble('oops!', C['yellow'], left=110, top=190, rotate=-6, tail='right', size=50),
              art('spiky-star.svg', right=110, top=150, width=120),
              art('sparkle.svg', left=170, top=520, width=60, swap=(C['ink'], C['paper']))]),
    dict(file='05-meet-bubbles', bg=C['cyan'], text=C['ink'], logo='pill', layout='text-bottom',
         eyebrow='Say hi to', title='Meet Bubbles.', line='Floats through the heavy days. Pops by to check on you.',
         art=[art('colours/bubbles-paper.svg', left=230, top=150, width=560),
              bubble('you ok?', C['pink'], right=90, top=110, rotate=6),
              art('sparkle.svg', left=130, top=170, width=56),
              art('sparkle.svg', left=190, top=250, width=30)]),
    dict(file='06-meet-starry', bg=C['ink'], text=C['paper'], logo='dark', layout='text-bottom',
         eyebrow='Say hi to', title='Meet Starry.', line='Here to remind you: small things count.',
         art=[art('colours/starry-yellow.svg', left=300, top=140, width=470),
              bubble('proud of you!', C['lime'], left=90, top=120, rotate=-5, tail='right'),
              art('sunburst.svg', right=110, top=470, width=120),
              art('spiky-star.svg', left=130, top=520, width=90, swap=('#B7F013', C['pink']))]),
    dict(file='07-meet-robo', bg=C['beige'], text=C['ink'], logo='light', layout='text-bottom',
         eyebrow='Say hi to', title='Meet Robo.', line='Printed layer by layer. Built to keep you company.',
         art=[art('colours/robo-lime.svg', left=250, top=190, width=540),
              bubble('beep boop!', C['pink'], left=90, top=110, rotate=-4, tail='right', size=44),
              art('grid-patch.svg', right=110, top=150, width=130),
              art('sparkle.svg', left=150, top=560, width=50)]),
    dict(file='08-meet-noodle', bg=C['orange'], text=C['ink'], logo='pill', layout='text-bottom',
         eyebrow='Say hi to', title='Meet Noodle.', line='Just hanging around until you smile.',
         art=[art('colours/noodle-lime.svg', left=340, top=0, width=420),
              bubble('hehe', C['paper'], left=130, top=470, rotate=-6, tail='right', size=50),
              art('emphasis.svg', right=150, top=470, width=100),
              art('sparkle.svg', right=190, top=250, width=54)]),
]

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    for p in POSTS:
        (OUT / f'{p["file"]}.svg').write_text(post(p))
        print(f'design/instagram/{p["file"]}.svg')
