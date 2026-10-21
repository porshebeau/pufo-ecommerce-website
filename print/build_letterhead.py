"""PUFO A4 letterhead (Pop Doodle Edition): a first page and a continuation page.

Output in print/letterhead/:
  pufo-letterhead.svg / .pdf               first page, 210x297 mm trim + 3 mm bleed (for the printer)
  pufo-letterhead-continuation.svg / .pdf  second and later pages, same size
  pufo-letterhead-print.pdf                both pages in one file, TrimBox/BleedBox set
  pufo-letterhead-digital.pdf              both pages cut to exact A4, for typing on or emailing
  proof.png                                both pages side by side with the trim line dashed. For checking only

All text is outlined, so the files need no fonts. The logo is the official vector from print/logo.

Run: python print/build_letterhead.py   (needs: fonttools reportlab svglib pypdf pypdfium2 pillow)
"""
import re
from pathlib import Path

from brandkit import DOODLES, INK, PAPER, blob_path, sparkle, text_path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'print' / 'letterhead'

TRIM_W, TRIM_H, BLEED = 210.0, 297.0, 3.0    # mm, A4
MARGIN = 20.0                                # mm from trim: logo, contact and the letter's text all align to it
W, H = TRIM_W + 2 * BLEED, TRIM_H + 2 * BLEED
LIME, PINK, VIOLET, YELLOW = '#B7F013', '#FF2E93', '#6D3DEB', '#FFE02E'

# Keep in step with src/lib/site.ts.
TAGLINE = 'joy, given shape.'
CONTACT = ['pufo.in', '@pufo.in']
PROMISE = 'Printed layer by layer in India.'

FOOTER_H = 16.0                              # mm, the lime band at the foot of the page (plus bleed)


def logo_svg(file, x, y, width):
    """Place an official logo SVG, `width` mm wide, with its top-left corner at (x, y)."""
    svg = (ROOT / 'print' / 'logo' / file).read_text()
    vx, vy, vw, vh = (float(n) for n in re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    # Prefix the clipPath ids so two logos on one page can't collide.
    prefix = Path(file).stem.replace('-', '')
    svg = re.sub(r'id="([^"]+)"', rf'id="{prefix}\1"', svg)
    svg = re.sub(r'url\(#([^)]+)\)', rf'url(#{prefix}\1)', svg)
    body = re.sub(r'^[\s\S]*?<svg[^>]*>', '', svg).replace('</svg>', '').strip()
    s = width / vw
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.5f}) translate({-vx} {-vy})">{body}</g>', vh * s


def doodle_svg(name, x, y, width, recolour=None):
    """Place a doodle from design/doodles, `width` mm wide, top-left at (x, y). Returns (svg, height_mm)."""
    svg = (DOODLES / f'{name}.svg').read_text()
    for old, new in (recolour or {}).items():
        svg = svg.replace(old, new)
    vx, vy, vw, vh = (float(n) for n in re.search(r'viewBox="([^"]+)"', svg).group(1).split())
    body = re.sub(r'^[\s\S]*?<svg[^>]*>', '', svg).replace('</svg>', '').strip()
    s = width / vw
    return f'<g transform="translate({x:.2f} {y:.2f}) scale({s:.5f}) translate({-vx} {-vy})">{body}</g>', vh * s


def squiggle(x0, x1, y, amp=1.1, wavelength=7.0):
    """A hand-drawn wavy rule from x0 to x1 at height y, as smooth quadratic curves."""
    d, x, up = f'M{x0:.2f} {y:.2f}', x0, True
    while x < x1:
        step = min(wavelength / 2, x1 - x)
        d += f'Q{x + step / 2:.2f} {y - amp if up else y + amp:.2f} {x + step:.2f} {y:.2f}'
        x += step
        up = not up
    return d


def outlined(font, text, size, x, y, fill, anchor='start', tracking=0.0):
    d, w = text_path(font, text, size, tracking_em=tracking)
    if anchor == 'end':
        x -= w
    return f'<path transform="translate({x:.2f} {y:.2f})" d="{d}" fill="{fill}"/>', w


def footer(ox, oy):
    """Lime band across the foot of the page: contact on the left, the promise and Xo on the right."""
    top = oy + TRIM_H - FOOTER_H
    parts = [f'<rect x="0" y="{top:.2f}" width="{W}" height="{H - top:.2f}" fill="{LIME}"/>',
             f'<path d="{squiggle(0, W, top, amp=1.2, wavelength=8)}" fill="none" stroke="{INK}" '
             f'stroke-width="0.6" stroke-linecap="round"/>']
    base = top + FOOTER_H / 2 + 1.2
    x = ox + MARGIN
    for i, item in enumerate(CONTACT):
        if i:
            dot, _ = outlined('dm-sb', '•', 2.9, x + 2.2, base, INK)
            parts.append(dot)
            x += 6.0
        p, w = outlined('dm-sb', item, 2.9, x, base, INK)
        parts.append(p)
        x += w
    xo, xo_w = outlined('dancing', 'Xo', 7.0, ox + TRIM_W - MARGIN, base + 0.8, INK, anchor='end')
    promise, _ = outlined('fraunces', PROMISE, 3.3, ox + TRIM_W - MARGIN - xo_w - 3.0, base, INK, anchor='end')
    parts += [promise, xo]
    return parts


def first_page():
    ox, oy = BLEED, BLEED
    parts = [f'<rect x="0" y="0" width="{W}" height="{H}" fill="{PAPER}"/>']

    # Top-right: a lime blob running off the corner into the bleed, with a pink spiky star
    # sitting on it and a violet sparkle beside it. Both clear of the logo and the letter area.
    parts.append(f'<path d="{blob_path(ox + TRIM_W - 58, oy - 28, 76, 66)}" fill="{LIME}"/>')
    star, _ = doodle_svg('spiky-star', ox + TRIM_W - 38, oy + 8, 24, {'#B7F013': PINK})
    parts.append(star)
    parts.append(f'<path d="{sparkle(ox + TRIM_W - 66, oy + 36, 3.4)}" fill="{VIOLET}"/>')

    # Wordmark, then the tagline under it.
    logo, logo_h = logo_svg('pufo-logo.svg', ox + MARGIN, oy + 18, 62)
    parts.append(logo)
    tag, _ = outlined('fraunces', TAGLINE, 5.2, ox + MARGIN, oy + 18 + logo_h + 8, INK)
    parts.append(tag)

    # Ink squiggle rule under the header, margin to margin: the letter starts below it.
    rule_y = oy + 52
    parts.append(f'<path d="{squiggle(ox + MARGIN, ox + TRIM_W - MARGIN, rule_y)}" fill="none" '
                 f'stroke="{INK}" stroke-width="0.5" stroke-linecap="round"/>')

    parts += footer(ox, oy)
    return wrap(parts, 'PUFO letterhead, first page, A4 + 3 mm bleed')


def continuation_page():
    ox, oy = BLEED, BLEED
    parts = [f'<rect x="0" y="0" width="{W}" height="{H}" fill="{PAPER}"/>']
    # Small blob in the corner and a small wordmark: enough to carry the brand without the header.
    parts.append(f'<path d="{blob_path(ox + TRIM_W - 30, oy - 20, 42, 38)}" fill="{LIME}"/>')
    logo, _ = logo_svg('pufo-logo.svg', ox + MARGIN, oy + 14, 30)
    parts.append(logo)
    parts += footer(ox, oy)
    return wrap(parts, 'PUFO letterhead, continuation page, A4 + 3 mm bleed')


def wrap(parts, title):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
            f'width="{W}mm" height="{H}mm" viewBox="0 0 {W} {H}">\n<title>{title}</title>\n'
            + '\n'.join(parts) + '\n</svg>\n')


def to_pdf(svg_file, pdf_file):
    """Vector PDF with the full bleed canvas as MediaBox and the A4 TrimBox inside it."""
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import RectangleObject
    from reportlab.graphics import renderPDF
    from reportlab.lib.units import mm
    from svglib.svglib import svg2rlg

    drawing = svg2rlg(str(svg_file))
    sx, sy = (W * mm) / drawing.width, (H * mm) / drawing.height
    drawing.width, drawing.height = W * mm, H * mm
    drawing.scale(sx, sy)
    renderPDF.drawToFile(drawing, str(pdf_file))

    reader, writer = PdfReader(str(pdf_file)), PdfWriter()
    page = reader.pages[0]
    b = BLEED * mm
    page.mediabox = RectangleObject([0, 0, W * mm, H * mm])
    page.bleedbox = RectangleObject([0, 0, W * mm, H * mm])
    page.trimbox = RectangleObject([b, b, (W - BLEED) * mm, (H - BLEED) * mm])
    writer.add_page(page)
    writer.add_metadata({'/Title': svg_file.stem, '/Author': 'PUFO'})
    with open(pdf_file, 'wb') as f:
        writer.write(f)


def digital(pdf_files, out):
    """The same pages cropped to exact A4, for Word/Docs backgrounds, typing on and email."""
    from pypdf import PdfReader, PdfWriter
    from pypdf.generic import RectangleObject
    from reportlab.lib.units import mm

    writer = PdfWriter()
    b = BLEED * mm
    for f in pdf_files:
        page = PdfReader(str(f)).pages[0]
        box = RectangleObject([b, b, (W - BLEED) * mm, (H - BLEED) * mm])
        page.mediabox = page.cropbox = page.trimbox = page.bleedbox = box
        writer.add_page(page)
    writer.add_metadata({'/Title': 'PUFO letterhead (digital A4)', '/Author': 'PUFO'})
    with open(out, 'wb') as fh:
        writer.write(fh)


def proof(pdf_files, out_png):
    import pypdfium2 as pdfium
    from PIL import Image, ImageDraw

    px_mm = 4
    tiles = []
    for f in pdf_files:
        img = pdfium.PdfDocument(str(f))[0].render(scale=px_mm * 25.4 / 72).to_pil().convert('RGB')
        d = ImageDraw.Draw(img)
        b, tw, th = BLEED * px_mm, TRIM_W * px_mm, TRIM_H * px_mm
        for x0, y0, x1, y1 in [(b, b, b + tw, b), (b + tw, b, b + tw, b + th), (b, b + th, b + tw, b + th), (b, b, b, b + th)]:
            steps = int(max(abs(x1 - x0), abs(y1 - y0)) // 8)
            for s in range(0, steps, 2):
                t0, t1 = s / steps, min((s + 1) / steps, 1)
                d.line([(x0 + (x1 - x0) * t0, y0 + (y1 - y0) * t0), (x0 + (x1 - x0) * t1, y0 + (y1 - y0) * t1)], fill=INK, width=1)
        tiles.append(img)
    gap = 40
    tw, th = tiles[0].size
    sheet = Image.new('RGB', (len(tiles) * (tw + gap) + gap, th + 2 * gap), '#FFFFFF')
    for i, t in enumerate(tiles):
        sheet.paste(t, (gap + i * (tw + gap), gap))
    sheet.save(out_png)


def main():
    from pypdf import PdfWriter
    OUT.mkdir(parents=True, exist_ok=True)
    pdfs = []
    for slug, svg_text in [('pufo-letterhead', first_page()), ('pufo-letterhead-continuation', continuation_page())]:
        svg = OUT / f'{slug}.svg'
        svg.write_text(svg_text)
        pdf = OUT / f'{slug}.pdf'
        to_pdf(svg, pdf)
        pdfs.append(pdf)
        print('wrote', svg.relative_to(ROOT), pdf.relative_to(ROOT))
    merged = PdfWriter()
    for p in pdfs:
        merged.append(str(p))
    merged.write(str(OUT / 'pufo-letterhead-print.pdf'))
    digital(pdfs, OUT / 'pufo-letterhead-digital.pdf')
    proof(pdfs, OUT / 'proof.png')
    for name in ('pufo-letterhead-print.pdf', 'pufo-letterhead-digital.pdf', 'proof.png'):
        print('wrote', (OUT / name).relative_to(ROOT))


if __name__ == '__main__':
    main()
