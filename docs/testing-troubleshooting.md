# Testing & Troubleshooting

---

## 1. Current Test Coverage (Honest State)

- **Automated test runner in repo:** **None** (no Jest, Vitest, or Playwright scripts are committed in `package.json`).
- **ESLint:** **Not installed/configured** (`npm run lint` exists in `package.json`, but no ESLint binary or config file exists in the repo).
- **Type safety & build:** `npx tsc --noEmit` (`strict: true`) and `npm run build` (`prisma generate && next build`) serve as the primary static verification gates.
- **Verification performed during P0/P1/P2 rollouts (ad-hoc `tsx` scripts outside git + SQL checks + local `next start` probes):**
  - P0 security unit tests: JWT `tokenVersion` revocation, HMAC OTP purpose isolation, prod fail-closed secret/email simulation guards, `safeMediaUrl`/`safeBillUrl`, sensitive identifier regexes (Delhi/BH plates, 17-char VIN, false-positive English word, Aadhaar, PAN).
  - P1 validation tests: `CURRENT_TERMS_VERSION`, `needsPolicyReconsent`, price-bound parsing (`blank`=unset, `0`=valid, non-neg integer, `min<=max`), neutral quick chats, static branding/SEO checks.
  - Stabilization HTTP probe: `/api/health`, `/robots.txt`, `/sitemap.xml`, `/terms`, `/privacy`, `/verify`, `/dashboard`, `/messages`, `/sell`, `/admin` titles/canonicals/`noindex`, fail-fast `400` price bounds, unauth `401` on `POST /api/auth/consent` & `POST /api/admin/categories`.
  - DB matrix verification: 4-vertical integrity on `nivaar-dev` & `nivaar-prod`, RLS/grants/constraints & Supabase Advisors.
- **Recommended next addition:** Commit a `tests/` suite with `tsx --test` or Vitest + Playwright e2e smoke specs covering all 4 verticals (not yet added).

---

## 2. Standard Verification Commands

```bash
# 1. Static TypeScript check
npx tsc --noEmit

# 2. Full Prisma client generation + Next.js production build
npm run build

# 3. Local HTTP health & SEO probe (start server, probe, stop)
# In production mode (with valid DB), expect:
#   GET /api/health                                  -> 200 {"ok":true,"db":"ok",...}
#   GET /api/listings?minPrice=50000&maxPrice=1000   -> 400
#   GET /api/listings?minPrice=-1                    -> 400
#   POST /api/auth/consent (unauthenticated)         -> 401
#   GET /robots.txt                                  -> Allow + Sitemap (prod) / Disallow: / (demo)
```

---

## 3. Multi-Vertical Regression Matrix (Manual QA on Demo)

Before promoting any release to production, verify on https://nivaar-demo.vercel.app/:

1. **Electronics:** Quick Chips visible; Storage/RAM/Battery/Warranty & `Invoice Declared` filters work; `/sell` shows fair-price band; `maxActiveListings = 3`.
2. **Furniture & Home:** Electronics-only filters hidden; `Invoice Declared` visible; `maxActiveListings = 5`.
3. **Vehicles:** Electronics filters & `Invoice Declared` hidden; Brand → Model → Variant dropdowns work + optional `Engine CC`; full plate/BH/VIN rejected; `maxActiveListings = 2`.
4. **Properties:** Condition grade hidden; `SALE`/`RENT`/`LEASE`/`PG` toggle works; `/mo` formatted on Rent/Lease/PG; Aadhaar/PAN blocked; `maxActiveListings = 2`.
5. **Cross-cutting:** Switching verticals clears incompatible URL/filter params; invalid price range shows inline error; fetch error never renders alongside empty-state card; unverified user blocked from posting/chatting; Email OTP verify + password reset invalidates prior session; Dashboard masked email + Settings menu + 2×2 capacity bars; multi-box floating chat dock (desktop 2–3 boxes, minimize pill, mobile full-screen sheet).

---

## 4. Known Inconsistencies & Bugs (Backlog)

| Area | Issue | Source |
|---|---|---|
| Meetup zones | `MEETUP_ZONES` keys `"Ahmedabad"`, but city dataset normalizes to `"Ahmadabad"` (falls back to generic zones) | `src/lib/constants.ts`, `indiaCitiesData.json` |
| Scripts | `prisma/schema.prisma` comment cites `npm run db:use:pg`, which does not exist in `package.json` | `prisma/schema.prisma`, `package.json` |
| Photo cap | `AdminVerticalsTab` / `admin/verticals` allow `maxPhotos <= 20`, but `createListingSchema` hard-caps `12` | `validators.ts`, `admin/verticals/route.ts` |
| Min price | Client `sell/page.tsx` enforces `₹500`, API schema enforces `₹100` | `sell/page.tsx`, `validators.ts` |
| Offer buttons | `messages/page.tsx` restricts Accept/Decline UI to `isSeller`, while `ChatDrawer` & API allow any non-sender recipient | `messages/page.tsx`, `ChatDrawer.tsx`, `offers/[messageId]` |
| Feed vs SEO | Public feed includes `RESERVED` listings (`status != "SOLD"`), while `sitemap.ts` & `generateMetadata` index `ACTIVE` only | `page.tsx`, `sitemap.ts`, `listings/[id]/page.tsx` |
| Spec filters | `specMin`/`specMax` run in JS after `take: 60` | `api/listings/route.ts` |
| Profile PATCH | Uncaught `req.json()` on malformed body → `500`; `avatarInitials` not recalculated on `name` edit | `api/auth/me/route.ts` |
| Rate limiter | Docstring says "Sliding-window" but implements fixed-window; in-memory `Map` has no eviction | `src/lib/rateLimit.ts` |
| Trust redirect | `trust/page.tsx` App Router `redirect()` renders HTTP `200` meta/client redirect rather than edge `307` | `src/app/trust/page.tsx` |
| Legacy files | `DEPLOY.md`, `prisma/schema.sqlite.prisma`, `prisma/dev.db`, unused `MAX_ACTIVE_LISTINGS_PER_USER`/`computeFairPriceBand`/`otpLoginSchema`/`aadhaarVerifySchema`/`validateCategorySpecs` | Repo root, `prisma/`, `src/lib/` |

---

## 5. Troubleshooting Runbook

- **`PrismaClientInitializationError: Authentication failed`:** Verify `DATABASE_URL` password matches Supabase DB password (URL-encode special characters like `@`, `#`, `:`, `/`) and uses pooled port `6543` with `?pgbouncer=true`; `DIRECT_URL` uses port `5432`.
- **Resend `403 You can only send testing emails to your own email address`:** Domain isn't verified in Resend yet, or `RESEND_FROM_EMAIL` doesn't use the verified `nivaarmarketplace.in` domain.
- **Auth throws `AUTH_SECRET must be set...` in prod:** `AUTH_SECRET` (or `EMAIL_OTP_SECRET` / `AADHAAR_HASH_SECRET`) is missing or `< 32` characters on Vercel.
- **Uploads return `503 Media storage is temporarily unavailable` in prod:** `S3_BUCKET`, `S3_ACCESS_KEY_ID`, or `S3_SECRET_ACCESS_KEY` is missing on Vercel (prod intentionally disables local disk fallback).
- **WhatsApp shows stale link preview title:** Meta caches OG tags aggressively. Run `https://developers.facebook.com/tools/debug/` → **Scrape Again**, or test with `?v=2`.
- **Demo banner / `noindex` / empty sitemap stuck after changing env var:** `NEXT_PUBLIC_DEMO_MODE` is inlined at **build time** — trigger a fresh Vercel build/redeploy after changing it.
- **Admin category/vertical change not immediately visible:** Allow up to 30s for other serverless isolates' in-memory config cache (`CACHE_TTL_MS = 30_000`) to expire.
- **Windows `git` lock or `EPERM mkdir`:** Close tools locking `.git/index.lock` or retry transient Node `mkdir` errors.
- **Local `next start` probe fails DB routes inside sandbox:** Expected when outbound Postgres network is blocked — `/api/health` cleanly returns `503 {"ok":false,"db":"error"}`.
