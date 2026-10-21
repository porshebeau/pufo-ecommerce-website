# PUFO — ecommerce storefront, admin and affiliate platform

PUFO sells cute electronic desk robots, 3D-printed desk gadgets and corporate gift boxes.

Next.js 16 · React 19 · Drizzle ORM on libSQL (SQLite / Turso) · Razorpay · Pop Doodle brand system (`pufo-brand-book.html`).

## Quick start

```bash
npm install
cp .env.example .env          # then set SESSION_SECRET (command is in the file)
npm run setup                 # create the database, seed the catalogue, create the root admin
npm run dev                   # http://localhost:3000
```

`npm run setup` prints the root admin's password **once** unless `ADMIN_PASSWORD` is set. Sign in at `/login`; staff land on `/admin`.

| Command | What it does |
| --- | --- |
| `npm run dev` / `build` / `start` | Develop, build, run in production |
| `npm test` | Checkout, stock, affiliate, payment-signature and permission tests |
| `npm run typecheck` | TypeScript |
| `npm run db:generate` | New migration after editing `src/db/schema.ts` |
| `npm run db:migrate` / `db:seed` | Apply migrations / seed (both idempotent) |

## What's included

**Storefront** (`src/app/(store)`): home, `/shop`, `/shop/[category]`, `/products/[slug]`, `/search`, cart, checkout (Razorpay UPI/cards + cash on delivery), order confirmation, customer accounts, `/earn` affiliate application, story, help, privacy and terms.

**Admin** (`src/app/admin`), role-based:

| Module | Root | Sales | Inventory | Finance | Ops | Marketing |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| Dashboard (real revenue, AOV, low stock, best sellers) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| Products (create/edit, photos, SEO fields, search preview) | ✓ | | ✓ | | | ✓ |
| Inventory (adjust with reason, full movement log) | ✓ | | ✓ | | ✓ | |
| Orders (status flow, tracking, cancel → restock) | ✓ | ✓ | | ✓ | ✓ | |
| Customers | ✓ | ✓ | | | | ✓ |
| Affiliates (approve/decline, codes, commission, payouts) | ✓ | ✓ | | ✓ | | ✓ |
| Team (add staff, change roles) | ✓ | | | | | |

Permissions live in `src/lib/permissions.ts` and are enforced in every page **and** server action.

## How the business rules work

- **Money** is stored in paise (₹1 = 100). Free shipping from ₹999 after discounts, otherwise ₹79; COD adds ₹50 (`src/lib/money.ts`).
- **Prices are never trusted from the browser.** Checkout re-reads them from the database (`src/lib/orders.ts`).
- **Stock** is reserved atomically at checkout (no overselling). Every change is logged in `inventory_movements`. Unpaid online orders release their stock after 45 minutes; cancelling restocks.
- **Payments:** Razorpay order → checkout popup → HMAC signature verified on the server. The `/api/webhooks/razorpay` webhook (`payment.captured`, `payment.failed`, `order.paid`) is a backup if the customer closes the tab. Without keys, checkout offers COD only.
- **Order emails** (`src/lib/order-emails.ts`, via Resend): order confirmation (COD at checkout, online once paid), shipped (with tracking number) and cancelled, plus an optional new-order alert to `ORDER_ALERT_EMAIL`. Each order gets each email at most once (`order_emails` table), even when the payment callback and webhook both fire. Without `RESEND_API_KEY` they're held and logged; the order page in admin shows each email's status with a **Send now / Send again** button. The admin dashboard lists any keys still missing.
- **Affiliates:** an application at `/earn` is approved in admin, which generates a code (e.g. `MIRA10`). The code gives the customer 10% off. A link `/?ref=MIRA10` attributes orders for 30 days. Commission (15%) is *pending* when paid, *payable* when delivered, *void* if cancelled; "Mark paid" records the payout.
- **Affiliate onboarding:** approving an application emails the affiliate their code and link (`src/lib/email.ts`, via Resend; "Email code" in admin resends it). Affiliates who sign up or log in with the email they applied with see their code, link, credited orders and commission on `/account`, with no customer details. Without `RESEND_API_KEY` the email is printed to the server log and admin is told to share the code by hand.

## SEO

- Static/ISR rendering for home, shop, category and product pages (5-minute revalidation; admin edits refresh instantly).
- Per-page titles, descriptions and canonicals. `noindex` on cart, checkout, account, orders, search and admin (plus an `X-Robots-Tag` header on admin).
- JSON-LD: Organization + WebSite with sitelinks search, Product with Offer, shipping and return policy, BreadcrumbList, and ItemList on listings.
- `/sitemap.xml` built from the database, with image entries. `/robots.txt` blocks everything on non-production URLs so staging is never indexed.
- A branded 1200×630 share image for every product at `/og/<slug>`, rendered in Syne, Fraunces and Dancing Script.
- Referral links redirect to the clean URL, so there's no duplicate content.
- Self-hosted fonts via `next/font` (no layout shift), `next/image` with AVIF/WebP, and editable meta title/description with a live Google preview in admin.

## Analytics & SEO tooling

- **GA4:** set `NEXT_PUBLIC_GA_ID` and the site sends page views, Core Web Vitals and the full ecommerce funnel (`view_item` → `add_to_cart` → `begin_checkout` → `add_payment_info` → `purchase`), plus `generate_lead` (affiliate applications) and `sign_up` (newsletter). With no ID set, nothing loads.
- **MCP servers** (`.mcp.json`, used by Claude Code in this folder). Credentials come from your shell environment, never from the repo:

| Server | What it's for | Set these first |
| --- | --- | --- |
| next-devtools | Live routes, errors, version-matched Next docs | — |
| chrome-devtools | Lighthouse SEO/a11y audits, Core Web Vitals traces | — |
| google-analytics (official) | Traffic, funnel and revenue reports | `gcloud auth application-default login --scopes=https://www.googleapis.com/auth/analytics.readonly,https://www.googleapis.com/auth/cloud-platform`, then `GOOGLE_APPLICATION_CREDENTIALS`, `GOOGLE_PROJECT_ID` |
| search-console (community `mcp-search-console`) | Rankings, clicks, indexing, sitemaps | OAuth client JSON → `GSC_OAUTH_CLIENT_SECRETS_FILE` |
| dataforseo (official) | Keyword research, SERPs, pay-as-you-go | `DATAFORSEO_USERNAME`, `DATAFORSEO_PASSWORD` |
| ahrefs (official, hosted) | Backlinks, competitor analysis | `AHREFS_MCP_KEY` (Account settings → API keys → Generate MCP key) |
| semrush (official, hosted) | Keyword and competitor intelligence | `SEMRUSH_API_KEY` (plan must include MCP access) |

Put the variables in `~/.zshrc` (for example, `export DATAFORSEO_USERNAME=…`) and restart Claude Code. The Python-based servers need `uv` and `pipx` (`brew install uv pipx`).

## Going live checklist

1. Set `NEXT_PUBLIC_SITE_URL` to the real domain (canonicals, sitemap, robots and Open Graph all use it).
2. Generate a fresh `SESSION_SECRET`, and set `ADMIN_EMAIL`/`ADMIN_PASSWORD` before seeding production.
3. Add live Razorpay keys and create the webhook (`https://<domain>/api/webhooks/razorpay`, events `payment.captured`, `payment.failed` and `order.paid`) with `RAZORPAY_WEBHOOK_SECRET`.
4. Verify the sending domain in Resend, then set `RESEND_API_KEY`, `EMAIL_FROM` and `ORDER_ALERT_EMAIL`.
5. Verify the domain in Google Search Console (`GOOGLE_SITE_VERIFICATION`) and submit `/sitemap.xml`.
6. Replace the arch artwork with product photography (admin → product → Upload photo, with alt text).
7. Have the privacy policy and terms reviewed (DPDP Act 2023), and add GST invoicing if required.

**Hosting.** On a VPS, Render or Railway, keep `data/` and `public/uploads/` on a persistent disk. On serverless hosts (Vercel, Netlify), use a hosted libSQL database (Turso: set `DATABASE_URL=libsql://…` and `DATABASE_AUTH_TOKEN`) and move uploads to object storage, because the local filesystem isn't persistent there.

## Not yet built

GST invoices, refunds through the Razorpay API (cancelling a paid order marks it refunded and tells the customer, but the refund itself is done by hand in the Razorpay dashboard), discount codes that aren't affiliate codes, product variants, reviews, and rate limiting on login and checkout.

## Brand and design files

`pufo-brand-book.html` is the design source of truth. Vector doodles live in `design/doodles/` (`npm run export:doodles`), Instagram masters in `design/instagram/` (`npm run make:instagram`), and print files (logo, letterhead) in `print/`.
