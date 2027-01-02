# AGENTS.md — Nivaar Marketplace Engineering & AI Agent Guide

Guidance for AI coding agents and new engineers working in this repository. Keep changes minimal, secure, backward-compatible, and grounded in existing patterns.

---

## 1. Critical Safety Rules

1. **Never read, print, commit, or expose `.env`, `.env.local`, `terraform.tfstate`, or real credentials.** Only reference `.env.example` with placeholders.
2. **Demo-first workflow:** Deploy and verify schema/code changes on **demo** (`personal/main` + `nivaar-dev`) first. Do **not** push to `origin/main` or execute SQL on `nivaar-prod` without explicit user approval.
3. **Never run destructive seeds on real databases:** `prisma/seed.ts` runs `deleteMany()` on `Report`, `Message`, `ChatThread`, `SavedListing`, `Listing`, and `User`, and `npm run db:reset` wipes the entire database.
4. **Never silently backfill policy consent:** Existing accounts with missing/stale `termsVersion` must explicitly confirm via `ReconsentBanner.tsx` → `POST /api/auth/consent`.
5. **Preserve privacy & eligibility boundaries:**
   - Do not expose `email`, `phone`, `passwordHash`, `isAdmin`, `aadhaarHash`, `aadhaarLast4`, `idProofUrl`, `tokenVersion`, or `billUrl` on public DTOs (`src/lib/serializers.ts`).
   - Do not collect or allow full vehicle plates, BH-series plates, 17-char VIN/chassis numbers, Aadhaar, or PAN in public fields (`detectSensitiveAssetIdentifier`).
   - Keep `"Email Verified"` strictly scoped to inbox control — never label it as government identity verification.
   - Keep internal `Feedback` table and `/api/feedback` + `/api/admin/feedback` dev/demo-only; production routes feedback via `mailto:support@nivaarmarketplace.in`.
6. **Fail closed in production:** Never re-introduce fallback secrets or simulated OTP delivery when `NODE_ENV === "production"` and `NEXT_PUBLIC_DEMO_MODE !== "true"`.

---

## 2. Repository Map

```text
prisma/
  schema.prisma                 Active PostgreSQL schema (matches schema.postgresql.prisma)
  schema.postgresql.prisma      Canonical PostgreSQL schema copy
  schema.sqlite.prisma          Legacy SQLite schema (outdated; do not use for prod)
  migrations-manual/            Manual SQL migrations, rollback scripts & backup queries
  seed*.ts, catalog-data*.ts    Legacy destructive seed + idempotent multi-category/vehicle seeds
infra/terraform/                AWS ap-south-1 S3 buckets (photos + private invoices) & IAM
src/
  app/                          Next.js 15 App Router pages, layouts, metadata & 40 API routes
  components/                   13 client UI components (AppProvider, MarketplaceFeed, ChatDrawer, etc.)
  lib/                          Domain, auth, validation, config, storage, pricing & city libs
docs/                           Developer-ready technical documentation + Mermaid diagrams
```

Note: `src/middleware.ts` does not exist; auth/authorization is enforced inside each route handler and server page.

---

## 3. Core Technical Invariants

- **Database access:** Prisma server-side only. All `public` tables have RLS enabled with **zero policies** and **zero grants** to `anon`, `authenticated`, or `PUBLIC`. Do not add permissive client-side Data API policies unless explicitly redesigning access control.
- **Session & revocation:** Use `getCurrentUser()` (verifies `User.tokenVersion` in Postgres) for state-changing or privileged routes. `getSession()` is JWT-only (zero DB) for read helpers.
- **Config-driven marketplace:** Verticals, categories, limits, rollout stages, and spec fields come from Postgres (`loadFullMarketplaceConfig()` / `getMarketplaceConfigForViewer()`), cached 30s per isolate. `DISABLED_VERTICALS` overrides even admin visibility.
- **Dual spec columns:** `POST /api/listings` writes both `specsData` (JSONB, preferred) and legacy `categorySpecs` (TEXT). Always strip `CategorySpecField.isSensitive` fields before returning listings.
- **Verification & quotas:** Posting, uploading, opening chats, and sending messages require `emailVerified`. Active listing caps come from `MarketplaceVertical.maxActiveListings` (not the unused `MAX_ACTIVE_LISTINGS_PER_USER` constant).
- **Design tokens:** Forest green `#124B43` (and `#124E46` on dashboard/chat surfaces), hover `#0D3832`, lime accent `#B9EA66`, canvas `#F7F8F4`, surface `#FFFFFF`, ink `#172522`, hairline `#E3E7DF`, headings `Manrope`, body `Inter`.

---

## 4. Standard Verification Commands

```bash
npx tsc --noEmit          # TypeScript strict check
npm run build             # prisma generate && next build
```

ESLint is not currently installed/configured in `package.json`, and no automated test runner is committed inside the repo yet — see [`docs/testing-troubleshooting.md`](./docs/testing-troubleshooting.md).

---

## 5. Known Gotchas (Do Not Miss)

- `prisma/seed-multi-category.ts` sets `furniture-home`, `vehicles`, and `properties` to `rolloutStage: "admin_only"` for fresh staging, whereas live dev & prod have all 4 verticals set to `"public"`.
- `NEXT_PUBLIC_*` env vars (including `NEXT_PUBLIC_DEMO_MODE`) are **inlined at build time**, not runtime.
- `prisma/schema.prisma` comment mentions `npm run db:use:pg`, which does not exist in `package.json`.
- `src/lib/moderation.ts` `MAX_ACTIVE_LISTINGS_PER_USER`, `src/lib/constants.ts` `computeFairPriceBand`, `src/lib/validators.ts` `otpLoginSchema` / `aadhaarVerifySchema`, and `src/lib/categorySpecs.ts` `validateCategorySpecs` are legacy/unused exports.
- See the full list of verified inconsistencies in [`docs/api-reference.md`](./docs/api-reference.md#known-inconsistencies--gaps) and [`docs/testing-troubleshooting.md`](./docs/testing-troubleshooting.md#known-inconsistencies--bugs).

---

## 6. Documentation Maintenance Policy (Mandatory)

**Update documentation whenever there are major changes or any new functional/architectural changes. If a task makes no relevant changes (e.g., typo fix, unchanged behavior, read-only audit), do NOT modify docs unnecessarily.**

| Change Area | Docs to Update |
|---|---|
| New/changed API route, method, validation, rate limit, or error code | `docs/api-reference.md` |
| Prisma schema, constraint, index, migration SQL, or RLS/grant change | `docs/database-design.md` (+ `docs/deployment-operations.md` if migration/rollback steps change) |
| New/renamed/removed environment variable or isolation rule | `.env.example` + `docs/environment-config.md` |
| Auth, OTP, session, crypto, storage, privacy, or security header change | `docs/security-privacy.md` |
| Vertical, category, limit, feature flag, spec, moderation, pricing, or policy version change | `docs/business-logic.md` (+ `README.md` if vertical summary changes) |
| Page route, SEO/metadata/sitemap/robots, component, or design token change | `docs/frontend-architecture.md` |
| Build, deploy, Vercel, Terraform, monitoring, backup, or rollback change | `docs/deployment-operations.md` |
| Major architecture decision or system boundary change | `docs/architecture.md` (+ `README.md` if overview changes) |
| Test suite or recurring operational issue added/resolved | `docs/testing-troubleshooting.md` |
| Setup/onboarding workflow change | `docs/onboarding.md` + `AGENTS.md` |
