# PUFO doodles & characters (vector)

Every character and doodle from the website as a standalone SVG, for Figma, Illustrator, Affinity, Canva and anything else that opens SVG. They are exported from the same components the site uses (`src/components/Characters.tsx` and `Doodles.tsx`), so they match the site exactly.

| Files | What they are |
|---|---|
| `pufo-doodle-sheet.svg` | All 24 pieces on one labelled artboard. The quickest way in: import it once and ungroup. |
| `<name>.svg` | Each piece on its own, in its default colour. |
| `colours/<character>-<colour>.svg` | Every character in all 10 brights (lime, green, yellow, orange, coral, pink, bubblegum, violet, blue, cyan) plus paper white. |

**Characters.** They are flat colour with ink details. Each character's body (head, arms, tail and all) is **one filled shape**, so select it and change the fill to recolour the whole character. Details layered on top of the body, such as Peek's eyelid and Robo's antenna ball, are separate shapes in the same colour; change those too:
- `wiggle` and `peek` are drawn entering from an edge, so their bodies are cut flat. Place them against the edge of a frame, card or page.
- `drop`, `bubbles`, `starry` and `robo` have full bodies and can stand anywhere.
- `noodle` hangs down from a top edge.

**Marks.** They are neon fills with an ink outline, or ink lines: `spiky-star`, `splash`, `lightbulb`, `curly-arrow`, `emphasis`, `grid-patch`, `ribbon`, `sparkle`, `sunburst`, `scribble-underline`, `word-circle`, and `speech-bubble-left` / `-right`. The speech bubbles are empty, so you type your own words; the site uses Syne ExtraBold for them.

**Sticker pack (`stickers/`).** A second family, imported from the hand-picked SVGs in `extras/` (kept untouched as the source) with colours snapped to the palette and canvases cropped to the artwork. `stickers/pufo-sticker-sheet.svg` has all of them on one artboard.
- Squiggles: `loop-*`, `zigzag-*`, `wave-*`, `curl-blue`, `spring-*`, `squiggle-blue`.
- Marks: `swoosh-arrow-ink` / `-blue`, `shine-lines-ink` / `-orange`.
- Bursts: `pow-bubblegum`, `pow-yellow`, `pow-spiky-yellow`, `pow-sparks-yellow`, `pow-halftone-yellow`, `pow-halftone-green`, `pow-coral`.
- Faces (put on any flat shape to make a character): `face-smug`, `face-sweet`, `face-grin`, `face-grumpy`, `face-surprised`, `face-bashful`, `face-worried`.
- Characters: `shouty`, `puff`, `drizzle`, `bean`, `fret`, `gloop`, `jelly`, `ribbit`.

These are filled shapes (no strokes), so they scale cleanly with no stroke settings. To add more, drop the SVG into `extras/`, give it a name in `NAMES` in `scripts/import-extras.cjs`, and run `npm run import:extras`. A file that is really a PNG wrapped in an SVG is refused, because it would blur when scaled; export it again as a true vector. They are for design work only and are not used on the website.

**Working with them**
- **Colours:** these are exact brand hex values. Ink is `#121014`. See `pufo-brand-book.html` for the full palette and pairing rules.
- **Line weights:** the marks and the characters' ink details are strokes. Scale strokes with the artwork (in Illustrator, turn on "Scale Strokes & Effects") or the lines will look too thin or too heavy. Expand or outline the strokes before sending anything to print.
- **Rules:** put doodles in open space, never on top of text, and use one or two per composition.

**Regenerating.** After changing a character in the code, run `npm run export:doodles`. It replaces only the SVG files; this README stays.
