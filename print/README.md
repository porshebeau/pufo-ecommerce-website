# Print files

Supplier-ready brand files for the Pop Doodle Edition.

| File | What it is | Send to |
|---|---|---|
| `letterhead/pufo-letterhead-print.pdf` | A4 letterhead: first page + continuation page, 3 mm bleed, TrimBox/BleedBox set, text outlined. Single pages and SVGs sit beside it | Stationery printer |
| `letterhead/pufo-letterhead-digital.pdf` | The same two pages cut to exact A4, to use as a Word/Google Docs page background or to type on | You |
| `logo/pufo-logo.svg`, `pufo-logo-stacked.svg`, `pufo-symbol.svg` (+ `-dark-bg`) | **Official vector logo**: sharp at any size | Anyone printing the logo. Send these first |
| `logo/*-print.png` | PNGs rendered from the vectors (6000 / 4000 / 2400 px wide) | Suppliers who can't take SVG |

Colours are sRGB screen values. Ask each supplier for a physical proof and approve it before any run. Lime, hot pink and orange will probably need fluorescent Pantone inks.

Robot packaging (box, name card, mailer) is still a proposal in the brand book, chapter 12. No print files exist for it yet.

## Rebuilding

The logo files come from the official vector artwork in `assets/brand-source/`: `npm run build:brand` rebuilds them along with the website logos and app icons.

```sh
pip install fonttools reportlab svglib pypdf pypdfium2 pillow
python print/build_letterhead.py  # A4 letterhead + letterhead/proof.png
```

`brandkit.py` holds the shared helpers (brand fonts as outlines, the blob, the sparkle) used by the letterhead and by `scripts/make_instagram.py`. `fonts/` holds static DM Sans cuts (SIL Open Font License, see `fonts/DMSans-OFL.txt`). The other brand fonts come from `assets/fonts/`.
