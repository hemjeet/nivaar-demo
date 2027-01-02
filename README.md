# Nivaar Marketplace

Hyperlocal, direct-owner C2C marketplace across India for **Electronics**, **Furniture & Home**, **Vehicles**, and **Properties**. Built for individual end-users (18+) with email-verified accounts, zero dealers, zero promoted ads, structured offers, and in-app chat.

- **Production:** https://www.nivaarmarketplace.in (`origin/main`)
- **Demo / Staging:** https://nivaar-demo.vercel.app (`personal/main`)

> **Status note:** The repository targets **Supabase PostgreSQL** (`prisma/schema.prisma`). Legacy SQLite files (`prisma/schema.sqlite.prisma`, `DEPLOY.md`) remain in the repo for history and are superseded by [`docs/`](./docs/README.md).

---

## Supported Verticals

Configured dynamically in PostgreSQL (`MarketplaceVertical` & `CatalogCategory`), currently all **4 verticals / 31 categories** are `public`:

| Vertical | Categories | Active Limit / User | Photos (Min–Max) | Transaction Types | Price Estimate |
|---|---:|---:|---:|---|---|
| **Electronics** | 8 | 3 | 2–6 | `SALE` | Enabled (`pricing.ts`) |
| **Furniture & Home** | 9 | 5 | 2–8 | `SALE` | Disabled |
| **Vehicles** | 6 | 2 | 2–10 | `SALE` | Disabled |
| **Properties** | 8 | 2 | 2–12 | `SALE`, `RENT`, `LEASE`, `PG` | Disabled |

Catalog seed coverage in production: **78** device types, **291** brands, **620** brand-category links, **917** models, **2,400** variants, and **138** dynamic specification fields.

---

## Key Features (Implemented)

- **Multi-Vertical Discovery Feed (`/`):** Server-rendered initial feed + URL/`localStorage`-synced filters, State → City drill-down across **7,732** Indian city records (**36** States/UTs, **7,531** unique names), IP/GPS location detection, vertical-scoped filters, dynamic spec filtering, and distinct empty / zero-result / error states.
- **7-Step Listing Wizard (`/sell`):** DB-driven hierarchy (`Vertical → Category → Device Type → Brand → Model → Variant`), `"Other / Not Listed"` custom catalog submissions with admin review, dynamic category spec validation, PII/plate/VIN/Aadhaar/PAN blocking, mandatory ≥2 distinct photos, and Electronics fair-price guidance.
- **Email-First Auth & Policy Consent:** Minimal registration (`Name`, `City`, `Email`, `Password`), 6-digit Email OTP verification (Resend in prod; simulated in demo/dev), password reset with `tokenVersion` JWT revocation, and explicit policy re-consent (`CURRENT_TERMS_VERSION = "2027-01-mv"`).
- **Dashboard (`/dashboard`):** Masked email toggle, consolidated account/privacy/security/sign-out settings menu, KPI cards, per-vertical quota progress bars, listing lifecycle controls (`ACTIVE` / `RESERVED` / `SOLD` / 7-day fair bump / delete), saved listings, and active chats.
- **Multi-Box Floating Chat & Offers (`ChatDrawer.tsx` + `/messages`):** Independent side-by-side floating chat windows on desktop/tablet (up to 3 on `≥1360px`, 2 on `768–1359px`, 1 full-screen sheet on mobile), minimize-to-pill, floating inbox launcher, 4s polling, structured offer accept/decline flow, and anti-scam keyword warnings.
- **Trust, Moderation & Admin Console (`/verify`, `/admin`):** Moderation queue, community report auto-hold (≥2 `OPEN` reports), dealer/spam heuristic scoring, catalog submission review & bulk JSON import, vertical/category/spec-field feature flags with `ConfigAuditLog`, and dev/demo-only feedback (`mailto:support@nivaarmarketplace.in` in prod).
- **SEO & Hardening:** Dynamic `sitemap.xml`, environment-aware `robots.txt`, canonical URLs, `noindex` on demo/private/inactive/unapproved listings, HTTP security headers & CSP, `/api/health`, `error.tsx`, and `not-found.tsx`.

---

## Tech Stack

- **Framework:** Next.js `15.5.x` (App Router), React `19.1.x`, TypeScript `5.9.x` (strict)
- **Styling:** Tailwind CSS v4 (`globals.css` CSS variables), `Manrope` + `Inter` (`next/font/google`), `lucide-react`
- **Database & ORM:** PostgreSQL (Supabase, `ap-south-1`), Prisma `6.16.x`
- **Auth & Security:** `jose` HS256 HTTP-only cookies, Node `crypto.scryptSync` + HMAC-SHA256 OTP, `zod`
- **External Services:** Resend (email OTP), Upstash Redis REST (rate limiting, with in-memory fallback), AWS S3 / Cloudflare R2 (`@aws-sdk/client-s3`), OpenStreetMap Nominatim (optional GPS reverse-geocoding), Vercel Analytics & Speed Insights

---

## Quick Start

```bash
npm install
cp .env.example .env      # Fill in local/dev PostgreSQL & random 32+ char secrets
npx prisma generate
npm run dev               # http://localhost:3000
```

> **Database warning:** Do **not** run `npm run db:seed` against staging or production — `prisma/seed.ts` wipes core tables (`deleteMany()`) and uses legacy fixtures. See [`docs/onboarding.md`](./docs/onboarding.md) and [`docs/deployment-operations.md`](./docs/deployment-operations.md).

### Available `package.json` Scripts

| Command | Action |
|---|---|
| `npm run dev` | Starts Next.js dev server on port `3000` |
| `npm run build` | Runs `prisma generate && next build` |
| `npm run start` | Serves production build on port `3000` |
| `npm run lint` | Invokes `next lint` *(ESLint is not installed/configured yet — see [`docs/testing-troubleshooting.md`](./docs/testing-troubleshooting.md))* |
| `npm run db:push` | Runs `prisma db push` |
| `npm run db:seed` | Runs `tsx prisma/seed.ts` *(legacy destructive seed — local disposable DB only)* |
| `npm run db:reset` | Runs `prisma db push --force-reset && tsx prisma/seed.ts` *(destructive)* |

---

## Documentation Index

| Document | Contents |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | Rules for AI coding agents & developers, repo map, invariants, and doc update policy |
| [`docs/README.md`](./docs/README.md) | Master documentation index, status legend, and reading paths |
| [`docs/architecture.md`](./docs/architecture.md) | Project overview, system architecture, decisions, Mermaid architecture & sequence diagrams |
| [`docs/database-design.md`](./docs/database-design.md) | Full 18-model schema, Mermaid ER diagram, indexes, constraints, migrations, RLS & grants |
| [`docs/api-reference.md`](./docs/api-reference.md) | All 40 API routes: methods, auth, rate limits, validation, schemas, error codes |
| [`docs/environment-config.md`](./docs/environment-config.md) | Every env var, `nivaar-dev`/`nivaar-prod`/demo isolation, build-time `NEXT_PUBLIC_*` rules |
| [`docs/security-privacy.md`](./docs/security-privacy.md) | Auth, `tokenVersion`, OTP, password reset, RLS, storage, privacy redactions & known gaps |
| [`docs/business-logic.md`](./docs/business-logic.md) | Verticals, categories, flags, limits, specs, moderation, listing lifecycle, pricing, consent |
| [`docs/frontend-architecture.md`](./docs/frontend-architecture.md) | Pages, layouts, SEO, 13 components, state, design tokens, responsive & error states |
| [`docs/deployment-operations.md`](./docs/deployment-operations.md) | Local dev, Vercel (`bom1`), manual migrations, Terraform S3, monitoring, backups, rollback |
| [`docs/testing-troubleshooting.md`](./docs/testing-troubleshooting.md) | Test coverage, commands, regression matrix, known inconsistencies & troubleshooting |
| [`docs/onboarding.md`](./docs/onboarding.md) | Step-by-step setup, conventions, contribution workflow & architectural guidelines |
| [`.env.example`](./.env.example) | Sanitized environment variable template (placeholders only) |
