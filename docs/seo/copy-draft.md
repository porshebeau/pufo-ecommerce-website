# PUFO search copy: 3D-printing range (draft for review)

**Status:** applied 20 Oct 2026 with the pivot to 3D-printed robots. The live copy is in `scripts/seo-copy.ts` and can be edited in admin.

**Products are placeholders.** The robots and prints in the seed (Bolt, Pip, Nova, Bitsy & Byte, Sprout, Chomp, Cable Critter, Mini Robot Keychain) are stand-ins until the real range is photographed and priced. Their names, sizes and features are invented. Rewrite their titles and descriptions when the real products land.

**Trend-led, volumes unchecked.** On 20 Oct 2026 DataForSEO and Semrush both turned down their logins (HTTP 401), and Ahrefs isn't connected. So the phrases follow what Indian sellers and gifting guides are pushing right now, not measured search volume:
- **Desk robots are a live gift category.** Indian retailers stock branded companion robots (Eilik, EMO, Loona) from about ₹8,000 and sell them as work-from-home desk companions and gifts. PUFO's angle is cute desk robots at a fraction of that price. Target: *desk robot*, *cute desk gadgets*, *desk companion robot*.
- **Tech gadgets lead corporate gifting.** They are pitched especially at IT companies, often at ₹500–₹2,000 per head, which is PUFO's price range. Target: *tech gifts for employees*, *corporate gifts for employees*.
- **Diwali (8 Nov 2026) is the peak.** The corporate gifting description mentions Diwali; take it out after the festival.
- **Functional 3D prints outsell decor.** Cable organisers and desk organisers lead. Target: *3D printed desk organiser*, *cable organiser*, *3D printed gifts*.
- **Not used:** sustainability. The trend exists, but PUFO is not positioned on it.

Once a keyword tool works, check these against real Indian volumes and swap in stronger phrases.

Sources: [xboom.in](https://www.xboom.in/ai-companion-robots/), [BoxUp](https://www.boxupgifting.com/blogs/corporate/ultimate-guide-to-corporate-gifting-in-india), [Zaggle](https://www.zaggle.in/knowledge-hub/blog/diwali-2025-corporate-gifting-guide-25-trending-ideas-for-clients-employees-and-partners), [Galaxy Bags](https://www.galaxybags.in/corporate-gifting-trends-india-2026/), [FlashForge](https://www.flashforge.com/blogs/news/best-things-to-3d-print), [Thotfy](https://thotfy.com/resources/blog-tales/5-high-demand-3d-printed-products-you-can-start-selling-today/).

**Rules this copy follows**
- Robots are electronic desk robots in 3D-printed shells. Don't claim features (AI, voice, motion, lights) until the real products confirm them.
- No eco or sustainability angle. PLA is named as the material, nothing more.
- Corporate gift boxes contain bath salts, so no medical claims: "unwind" and "soak" are fine; "cures", "relieves" and "detox" are not.
- Titles are 53 characters or fewer (the site adds " · PUFO"). Descriptions are 155 or fewer. `tests/seo-copy.test.ts` enforces both limits.

---

## Home page
**Meta title:** PUFO — Cute Desk Robots & 3D-Printed Gadgets in India
**Meta description:** Cute electronic desk robots, 3D-printed desk gadgets and corporate tech gifts, designed and printed in India. Joy, given shape.

## Categories

| Category | Target phrases | Meta title |
|---|---|---|
| Robots | desk robot, cute desk gadgets, desk companion robot | Cute Desk Robots & Desk Gadgets, Made in India |
| 3D prints | 3d printed desk organiser, cable organiser, 3d printed gifts | 3D-Printed Desk Organisers & Gifts in India |
| Corporate gifting | tech gifts for employees, corporate gifts for employees, Diwali corporate gifts | Tech Gifts for Employees & Corporate Gift Boxes |

Each category's description and "About" intro are in `scripts/seo-copy.ts`.

## Corporate gift boxes
The six boxes (Team Unwind, Desk Glow, Keepsake, Onboarding Kit, Thank-You Trio, Bouquet Box) are made from the pre-pivot handmade stock, and every bundle's stock count matches its scarcest component. Once a box sells out, set it to draft or archived in admin rather than restocking it.
