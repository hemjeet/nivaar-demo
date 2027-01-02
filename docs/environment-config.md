# Environment Configuration & Isolation

Sanitized template: [`.env.example`](../.env.example). **Never commit `.env`, `.env.local`, `terraform.tfstate`, or real credentials.**

---

## 1. Environment Variable Reference

> **`NEXT_PUBLIC_*` variables are inlined at `next build` time** — changing them in Vercel requires a rebuild/redeploy. Server-only variables are read at request time.

| Variable | Scope | Req / Opt | Applicable Env | Purpose & Code Reference |
|---|---|---|---|---|
| `DATABASE_URL` | Server | **Required** | All | PostgreSQL pooled URL (`port 6543`, `?pgbouncer=true`). `prisma/schema.prisma`, `src/lib/db.ts` |
| `DIRECT_URL` | Server | **Required** | All | PostgreSQL direct URL (`port 5432`) for schema DDL/push. `prisma/schema.prisma` |
| `AUTH_SECRET` | Server | **Required in prod** (≥32 chars) | All | Signs/verifies `nivaar_session` HS256 JWT; fallback secret for OTP/Aadhaar HMAC if omitted. `src/lib/auth.ts` |
| `EMAIL_OTP_SECRET` | Server | Recommended in prod (≥32 chars; falls back to `AUTH_SECRET`) | All | HMAC-SHA256 secret for `EmailOtp.codeHash`. `src/lib/emailProvider.ts` |
| `AADHAAR_HASH_SECRET` | Server | Recommended in prod (≥32 chars; falls back to `AUTH_SECRET`) | All | HMAC-SHA256 secret for `User.aadhaarHash`. `src/lib/password.ts` |
| `FORCE_SECURE_COOKIES` | Server | Recommended (`"true"`) | Demo / Prod | Forces `Secure` flag on `nivaar_session` even outside `NODE_ENV=production`. `src/lib/auth.ts` |
| `NEXT_PUBLIC_APP_URL` | Client + Server | Recommended | Demo / Prod | Canonical origin for `metadataBase`, `robots.ts`, `sitemap.ts`, email logo URL, DigiLocker redirect. Defaults to `https://www.nivaarmarketplace.in` |
| `S3_REGION` | Server | Optional (default `ap-south-1`) | Demo / Prod | AWS S3 / R2 region. `src/lib/storage.ts`, `src/lib/validators.ts` |
| `S3_BUCKET` | Server | **Required in prod** | Demo / Prod | Public listing photos bucket. Prod uploads fail closed with `503` if missing |
| `S3_PRIVATE_BUCKET` | Server | **Strongly recommended** | Demo / Prod | Private bucket for invoices & ID proofs. *Falls back to `S3_BUCKET` if unset!* |
| `S3_ACCESS_KEY_ID` | Server | **Required in prod** | Demo / Prod | IAM access key ID for S3/R2 |
| `S3_SECRET_ACCESS_KEY` | Server | **Required in prod** | Demo / Prod | IAM secret access key for S3/R2 |
| `S3_PUBLIC_BASE_URL` | Server | Optional | Demo / Prod | CDN/custom domain prefix for photo URLs & `safeMediaUrl` validation |
| `S3_ENDPOINT` | Server | Optional (R2 only) | Demo / Prod | Custom endpoint; enables `forcePathStyle: true` |
| `UPSTASH_REDIS_REST_URL` | Server | Recommended in prod | Demo / Prod | Upstash Redis REST base URL (`rateLimit.ts`); falls back to in-memory `Map` |
| `UPSTASH_REDIS_REST_TOKEN` | Server | Recommended in prod | Demo / Prod | Upstash bearer token |
| `RESEND_API_KEY` | Server | **Required in real prod** | Prod (opt demo/dev) | Sends real OTP & password-reset emails via Resend API. `src/lib/emailProvider.ts` |
| `RESEND_FROM_EMAIL` | Server | Optional | Prod | Sender header; default `"Nivaar Marketplace <verify@nivaarmarketplace.in>"` |
| `NEXT_PUBLIC_DEMO_MODE` | Client + Server | **Must be unset/`false` in prod** | Demo only (`"true"`) | Enables DEMO banner, simulated OTP (`demoCode`), `noindex` robots/metadata, empty sitemap, demo DigiLocker, internal feedback |
| `ENABLE_DEMO_AUTH` | Server | **Must be unset/`false` in prod** | Demo only (`"true"`) | Required **with** `NEXT_PUBLIC_DEMO_MODE="true"` for `POST /api/auth/demo` |
| `NEXT_PUBLIC_ENABLE_DEMO_AUTH` | Client | **Must be unset/`false` in prod** | Demo only (`"true"`) | Shows one-click demo login buttons in `AppProvider.tsx` |
| `ENABLE_INTERNAL_FEEDBACK` | Server | **Unset in prod** | Dev / Demo | Enables `POST /api/feedback` & `GET /api/admin/feedback` (also auto-on in demo/non-prod) |
| `NEXT_PUBLIC_ENABLE_INTERNAL_FEEDBACK` | Client | **Unset in prod** | Dev / Demo | Shows internal modal in `DemoFeedbackButton.tsx` instead of `mailto:support@nivaarmarketplace.in` |
| `ENABLE_MANUAL_ID_REVIEW` | Server | Optional (unset/`false`) | Opt-in non-demo prod | Enables `POST /api/auth/verify-manual` |
| `DISABLE_REAL_ID_UPLOADS` | Server | Optional (`"true"`) | Kill-switch | Hard-disables `POST /api/auth/verify-manual` |
| `DISABLED_VERTICALS` | Server | Optional | Emergency kill-switch | Comma-separated vertical or category IDs hidden from **everyone including admins** |
| `CASHFREE_CLIENT_ID` | Server | Optional (future/gated) | Sandbox / Prod | Enables Cashfree DigiLocker in `digilockerProvider.ts` |
| `CASHFREE_CLIENT_SECRET` | Server | Optional (future/gated) | Sandbox / Prod | Cashfree API secret |
| `CASHFREE_ENV` | Server | Optional (`sandbox`) | Sandbox / Prod | `production` → `api.cashfree.com`, else `sandbox.cashfree.com` |
| `MSG91_AUTH_KEY` | Server | Planned / unused | — | Read only in `verificationProviders.ts` UI metadata; **no SMS code exists** |
| `NODE_ENV` | Platform | Auto-set | All | Controls cookie `Secure`, CSP `upgrade-insecure-requests`, fail-closed secrets, local upload fallback |
| `VERCEL_URL` | Platform | Auto-set | Vercel | Email asset base fallback |
| `VERCEL_PROJECT_PRODUCTION_URL` | Platform | Auto-set | Vercel | Email asset base & DigiLocker origin fallback |

---

## 2. Environment Isolation Matrix

| Aspect | Local Dev | Demo (`nivaar-demo`) | Production (`nivaar-prod`) |
|---|---|---|---|
| Git Remote / Branch | Local working tree | `personal/main` | `origin/main` |
| URL | `http://localhost:3000` | `https://nivaar-demo.vercel.app` | `https://www.nivaarmarketplace.in` |
| Supabase Project | `nivaar-dev` (separate project) | `nivaar-dev` (separate project) | `nivaar-prod` (isolated project) |
| Public Tables | 18 (includes `Feedback`) | 18 (includes `Feedback`) | 17 (`Feedback` absent) |
| `NEXT_PUBLIC_DEMO_MODE` | Optional (`true` for preview) | `"true"` | **Unset / `false`** |
| `ENABLE_DEMO_AUTH` | Optional | `"true"` | **Unset / `false`** |
| Email OTP | Simulated if no `RESEND_API_KEY` | Simulated (`demoCode` shown) | Live Resend (`verify@nivaarmarketplace.in`) |
| Feedback Widget | Internal DB modal | Internal DB modal | `mailto:support@nivaarmarketplace.in` (`404` API) |
| Uploads | Local `public/uploads/` fallback | Cloud S3/R2 (required on Vercel) | Cloud S3/R2 (fails closed `503` if unset) |
| Robots / Sitemap | Demo rules if flag set | `Disallow: /`, empty sitemap | `Allow: /`, active listings sitemap |
| Search Indexing | `noindex` if demo flag set | `noindex, nofollow` | `index, follow` (public active pages only) |

---

## 3. Configuration Inconsistencies Flagged

- `.env.example` previously listed stale `nivaar.in` sender/CDN examples and omitted `ENABLE_INTERNAL_FEEDBACK`, `NEXT_PUBLIC_ENABLE_INTERNAL_FEEDBACK`, `ENABLE_MANUAL_ID_REVIEW`, `DISABLE_REAL_ID_UPLOADS`, and `DISABLED_VERTICALS` (updated in `.env.example` alongside this doc).
- Feedback flags use separate names on client (`NEXT_PUBLIC_ENABLE_INTERNAL_FEEDBACK`) and server (`ENABLE_INTERNAL_FEEDBACK`) — both must match when overriding outside demo mode.
- `MSG91_TEMPLATE_ID` appeared in old `.env.example` but is not referenced anywhere in `src/`.
