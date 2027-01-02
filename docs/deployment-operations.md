# Deployment, Infrastructure & Operations

> **Note:** Legacy [`DEPLOY.md`](../DEPLOY.md) describes an older NCR/SQLite/SMS-OTP/Aadhaar MVP and is **superseded by this document**.

---

## 1. Hosting & Branch Topology

| Environment | Git Remote & Branch | Live URL | Region | Database |
|---|---|---|---|---|
| **Demo / Staging** | `personal` → `main` | https://nivaar-demo.vercel.app | `bom1` (Mumbai) | `nivaar-dev` (Supabase `ap-south-1`) |
| **Production** | `origin` → `main` | https://www.nivaarmarketplace.in | `bom1` (Mumbai) | `nivaar-prod` (Supabase `ap-south-1`) |

- Vercel configuration: [`vercel.json`](../vercel.json) pins serverless functions to `bom1`.
- Build command (`package.json`): `prisma generate && next build`.
- **Standard release flow:** Feature branch → verify locally (`tsc`, `build`, checks) → push to `personal/main` (demo) → manual QA → explicit approval → fast-forward merge to `main` → push to `origin/main` (prod).

---

## 2. Database Migrations & Seed Scripts

There is **no automated CI/CD or Prisma Migrate folder**. Migrations live in [`prisma/migrations-manual/`](../prisma/migrations-manual/) and are applied **dev first, prod only after approval**:

1. **Snapshot prod first:** Run [`backup_queries.sql`](../prisma/migrations-manual/backup_queries.sql) and save the JSON output. On Supabase Free tier, also export table CSVs or run `pg_dump` prior to destructive DDL.
2. **Apply migration on `nivaar-dev`**, validate queries and Supabase Security/Performance Advisors.
3. **Apply migration on `nivaar-prod`**, wrapped in `BEGIN; ... COMMIT;`.
4. **Verify post-migration counts & grants:** Confirm row counts match snapshot, 0 tables missing RLS, 0 `anon`/`authenticated`/`PUBLIC` grants, and 0 advisor warnings/errors.

**Seed Scripts — CAUTION:**
| Script | Safe to Re-Run? | Purpose |
|---|---|---|
| `prisma/seed.ts` (`npm run db:seed`) | **NO — DESTRUCTIVE** | Calls `deleteMany()` on `Report`, `Message`, `ChatThread`, `SavedListing`, `Listing`, `User`; uses legacy NCR fixtures. **Disposable local DB only!** |
| `prisma/seed-multi-category.ts` | Idempotent | Seeds 4 verticals, categories, and spec fields *(note: defaults non-electronics to `admin_only`!)* |
| `prisma/seed-catalog.ts` | Idempotent | Seeds electronics catalog (`catalog-data*.ts`) |
| `prisma/seed-vehicles-catalog.ts` | Idempotent | Seeds India vehicles catalog (batched `createMany`) |
| `prisma/seed-vehicles-2026-update.ts` | Idempotent | Verified 2025–2026 + historic vehicle trims |

---

## 3. Object Storage — AWS Terraform (`infra/terraform/`)

Provisions Mumbai (`ap-south-1`) storage with least-privilege IAM:
- **Public photos bucket:** Encrypted (`AES256`), public `s3:GetObject` scoped to `/listings/*`, CORS allowing `GET/PUT/HEAD` from `var.allowed_origins`.
- **Private invoices bucket:** Encrypted (`AES256`), **versioned**, all public access blocked, CORS configured.
- **IAM user (`nivaar-ncr-<env>-s3-uploader`):** Scoped to `PutObject`, `GetObject`, `DeleteObject` on both buckets only.
- **Never commit** `terraform.tfstate`, `.terraform/`, or `*.tfvars` (note: check `infra/terraform/terraform.tfstate` is gitignored — keep local state secure or migrate to remote encrypted S3 state).
- **Important:** When creating a prod environment manually or on R2, ensure **`S3_PRIVATE_BUCKET`** is set (without it, invoices fall back to `S3_BUCKET`) and add `https://www.nivaarmarketplace.in` to `allowed_origins`.

---

## 4. Monitoring, Health & Logging

- **Health endpoint:** `GET /api/health` (`force-dynamic`, `Cache-Control: no-store`) executes `SELECT 1`. Returns `200 { ok: true, db: "ok", latencyMs }` or `503 { ok: false, db: "error" }`. Wire external uptime probes (e.g., UptimeRobot / Better Stack) here.
- **Telemetry:** `@vercel/analytics` and `@vercel/speed-insights` are mounted in `src/app/layout.tsx`.
- **Error boundaries & logs:** `src/app/error.tsx` and `src/app/global-error.tsx` log `error.digest || error.name` only. `src/instrumentation.ts` exports `onRequestError` emitting redacted JSON (`method`, `routePath`, `routeType`, `errorType`, `digest`) with zero headers, cookies, bodies, or stack traces. API routes log HTTP status or error `.name` only.
- **CI:** [`.github/workflows/ci.yml`](../.github/workflows/ci.yml) runs `tsc --noEmit`, `npm audit --omit=dev --audit-level=high`, and `npm run build` on PRs and pushes to `main`.
- **No external APM/Sentry configured** yet; inspect Vercel Function Logs and Supabase Logs Explorer during incidents.

---

## 5. Backups & Rollback Procedures

- **Code rollback:** Promote the previous known-good deployment in Vercel Dashboard, **or** revert `origin/main` to the prior commit (e.g. `83e9be0` before P2/stabilization, `0ac6b6f` before P0/P1).
- **DB P1 rollback:** Run [`p1_multi_vertical_ux_rollback.sql`](../prisma/migrations-manual/p1_multi_vertical_ux_rollback.sql) (drops `CatalogCategory_shortLabel_lower_key`, restores `"Commercial"`).
- **DB P0 rollback:** Run [`p0_security_hardening_rollback.sql`](../prisma/migrations-manual/p0_security_hardening_rollback.sql) (drops 5 CHECK constraints and optionally `tokenVersion` — intentionally does **not** restore insecure `anon`/`authenticated` grants).
- **Emergency vertical kill-switch (no redeploy of code needed):** Set `DISABLED_VERTICALS="vehicles,properties"` in Vercel env (takes effect after redeploy/restart) or toggle `isEnabled=false` / `rolloutStage="off"` in `/admin` (propagates across isolates within 30s).

---

## 6. Pre-Prod Release Checklist

1. `npx tsc --noEmit` and `npm run build` pass with exit 0.
2. Changes verified on demo (`https://nivaar-demo.vercel.app/`).
3. Prod Vercel env vars confirmed (`AUTH_SECRET`, `EMAIL_OTP_SECRET`, `AADHAAR_HASH_SECRET`, `FORCE_SECURE_COOKIES=true`, `RESEND_API_KEY`, `S3_*` including `S3_PRIVATE_BUCKET`, `UPSTASH_REDIS_REST_*`; demo flags unset/`false`).
4. `backup_queries.sql` snapshot saved before any prod SQL migration.
5. Explicit approval obtained; post-deploy smoke-check `/api/health`, `/robots.txt`, `/sitemap.xml`, `/`, `/listings/[id]`, `/dashboard`, and Supabase advisors.
