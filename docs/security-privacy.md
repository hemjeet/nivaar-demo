# Authentication, Security & Privacy

---

## 1. Authentication & Session Lifecycle (`src/lib/auth.ts`)

- **Model:** Email-first password authentication (`scryptSync` + 16-byte random salt, 64-byte key, `timingSafeEqual`) with mandatory 6-digit Email OTP verification before posting, uploading, chatting, or messaging.
- **Session cookie:** `nivaar_session` — `HS256` JWT via `jose`, `httpOnly: true`, `sameSite: "lax"`, `path: "/"`, `maxAge: 14 days`, `secure: NODE_ENV === "production" || FORCE_SECURE_COOKIES === "true"`.
- **Claims:** `{ userId, username, tv }`, where `tv` mirrors `User.tokenVersion`.
- **Secret fail-closed:** `AUTH_SECRET` must be ≥32 chars in production (throws on boot/request if missing).
- **Revocation:**
  - `getCurrentUser()` verifies JWT **and** queries `User.tokenVersion` in Postgres; returns `null` if `row.tokenVersion !== tokenTv`, stripping `tokenVersion` before returning `authUserSelect`.
  - Pre-migration JWTs lacking `tv` default to `0` (remain valid until the user resets their password).
  - Password reset (`POST /api/auth/password-reset/confirm`) increments `tokenVersion` inside `prisma.$transaction`, immediately invalidating all prior sessions across devices, and clears the current cookie.
  - Note: `getSession()` is JWT-only (zero DB) and should only be used for non-privileged read helpers.

---

## 2. Email OTP & Password Reset Safeguards (`src/lib/emailProvider.ts`)

| Safeguard | Value / Implementation |
|---|---|
| Code entropy | `crypto.randomInt(100000, 1000000)` (6 digits) |
| Storage | HMAC-SHA256 hex hash only (`EMAIL_OTP_SECRET \|\| AUTH_SECRET`, min 32 chars in prod); never plaintext |
| Purpose isolation | `verify` hashes `${email}:${code}`; `reset` hashes `reset:${email}:${code}`; verified via `timingSafeEqual` |
| Expiry | `10 minutes` (`410 Gone` when expired) |
| Attempt cap | `5` wrong attempts per OTP (`429`, returns `attemptsRemaining`) |
| Resend cooldown | `60 seconds` DB-backed via `EmailOtp.lastSentAt` |
| Rate limits | Verify send: `5 / 15m` per user+email, `15 / 15m` per IP. Reset send: `5 / 15m` per email, `15 / 15m` per IP |
| Anti-enumeration | `password-reset/send` returns identical `200` message regardless of whether email exists (silent cooldown) |
| Failed delivery cleanup | Deletes newly inserted `EmailOtp` row if Resend returns non-2xx or network error |
| Prod simulation guard | Real prod without `RESEND_API_KEY` **never** simulates email and **never** returns `demoCode` |

---

## 3. Optional / Gated Identity Providers

- **DigiLocker / Cashfree (`src/lib/digilockerProvider.ts`):** Not required for MVP. Uses Cashfree when `CASHFREE_CLIENT_ID` + `CASHFREE_CLIENT_SECRET` are set and `NEXT_PUBLIC_DEMO_MODE !== "true"`. Stores only `aadhaarLast4` and salted HMAC-SHA256 `aadhaarHash` (dedupes accounts). In real prod without keys, returns `"disabled"`.
- **Manual ID review (`POST /api/auth/verify-manual`):** Opt-in only (`ENABLE_MANUAL_ID_REVIEW === "true"`, non-demo, `DISABLE_REAL_ID_UPLOADS !== "true"`), requires `emailVerified`, accepts `private://` proofs (non-prod allows `/uploads/`).
- **MSG91 SMS OTP:** **Planned only** — referenced in `verificationProviders.ts` metadata, no SMS routes exist.

---

## 4. Rate Limiting (`src/lib/rateLimit.ts`)

- Uses **Upstash Redis REST** (`POST /pipeline`: `INCR` + `EXPIRE ... NX`) when `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN` are set.
- Falls back to a per-isolate in-memory `Map<string, { count, resetAt }>` if Upstash is unset, returns `!ok`, or throws.
- **Accuracy note:** Code docstring says "Sliding-window", but both implementations are **fixed-window** counters. Upstash branch returns `windowSec` as `resetSec` (not remaining TTL). In-memory `Map` has no periodic pruning.

---

## 5. Storage & Upload Security (`src/lib/storage.ts`)

- Allowed types: `image/jpeg`, `image/png`, `image/webp`; `MAX_UPLOAD_BYTES = 5 MB`.
- `POST /api/upload` checks actual **magic bytes** (`FF D8 FF`, `89 50 4E 47`, `RIFF....WEBP`) before writing.
- `POST /api/upload/presign` binds `ContentLength` (`sizeBytes`) and `ContentType` on 300s S3/R2 `PutObjectCommand` URLs.
- Production **never** falls back to local disk (`503` if cloud storage unconfigured).
- `purpose: "bill"` stores under `invoices/` with `private://` prefix (intended for `S3_PRIVATE_BUCKET`; 600s signed read URLs via `getPrivateInvoiceSignedUrl`).
- Deleting a listing (`DELETE /api/listings/[id]`) runs best-effort `deleteListingMediaFromCloud()`, strictly matching only keys owned by this environment's `S3_BUCKET` / `S3_PUBLIC_BASE_URL` under `listings/` and `private://invoices/` (never deletes `/seed/`, external URLs, or another environment's bucket).
- `safeMediaUrl` (`validators.ts`) allows `/seed/*` and HTTPS URLs matching `S3_PUBLIC_BASE_URL` / `S3_BUCKET` host in prod (blocks `http://localhost` and `/uploads/` in prod).

---

## 6. Data Protection, Privacy & Eligibility Safeguards

- **Public DTO redaction (`src/lib/serializers.ts`):**
  - `publicUserSelect` excludes `email`, `phone`, `passwordHash`, `isAdmin`, `aadhaarHash`, `aadhaarLast4`, `idProofUrl`, `tokenVersion`, and consent timestamps.
  - `serializeListing` always sets `billUrl: null`, masks `imeiMasked` to `••••<last4>`, strips prototype keys, and hides `moderationNote`, `dealerFlagScore`, `spamFlags`, and `reportsCount` unless `{ includeModeration: true }` (owner or admin only).
  - `stripSensitiveSpecs()` removes any `CategorySpecField` marked `isSensitive: true`.
- **Sensitive asset identifier blocking (`marketplaceConfig.ts`):** Blocks full vehicle plates (`DL 3C AB 1234`), BH-series plates (`22 BH 4512 AA`), 17-char alphanumeric VIN/chassis tokens (ignores pure-letter English words), 12-digit Aadhaar numbers, and PAN numbers.
- **Location privacy:** IP lookup or optional browser GPS sent to OSM Nominatim (`User-Agent` compliant, 4s timeout) solely to resolve city/locality; precise GPS coordinates are **never stored**.
- **Eligibility & consent:** Mandatory 18+ age, individual end-user, Terms, and Privacy Policy acceptance recorded with timestamps and `termsVersion = "2027-01-mv"`. Existing users without current version see `ReconsentBanner` (never silently backfilled).
- **HTTP security headers (`next.config.ts`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=(self)`, `Strict-Transport-Security: max-age=63072000; includeSubDomains`, and `Content-Security-Policy` (`object-src 'none'`, `frame-ancestors 'none'`, `base-uri 'self'`, `form-action 'self'`, `upgrade-insecure-requests` in prod).
- **Feedback isolation:** Internal `Feedback` table exists in `nivaar-dev` only; `/api/feedback` & `/api/admin/feedback` return `404` in real prod.
- **Database lockdown:** RLS enabled on all public tables with **0 policies** and **0 grants** to `anon`/`authenticated`/`PUBLIC` (see [`database-design.md`](./database-design.md#4-supabase-rls--access-boundaries)).

---

## 7. Known Security Gaps & Hardening Backlog

1. **`S3_PRIVATE_BUCKET` fallback risk:** If unset, `purpose: "bill"` writes invoices into `S3_BUCKET`. Confirm `S3_PRIVATE_BUCKET` is configured with public access blocked in AWS/R2.
2. **Presigned upload bypasses magic-byte check:** `upload/presign` validates MIME & size only (unlike `upload/route.ts`).
3. **DigiLocker callback session binding:** `digilocker/callback` does not verify `verificationId` was issued to `user.id` (currently gated off in real prod without Cashfree keys).
4. **Manual ID approval flag conflation:** `admin/verifications/[userId]` sets `aadhaarVerified: true` even for non-Aadhaar proof types.
5. **No `purpose` column on `EmailOtp`:** Issuing a verify OTP invalidates an active reset OTP for the same email (and vice versa).
6. **Read-only admin & select utility routes lack rate limiting** *(all `/api/admin/**` write routes now enforce `60/60s` or `10/300s` per admin)*.
7. **Consent version not server-enforced:** Mutation routes do not yet reject users with stale/null `termsVersion`.
8. **`supabase_admin` default ACLs:** Superuser-owned default grants cannot be altered from the `postgres` role (mitigated by `p2_rls_auto_enable.sql` once applied on prod).
9. **No CAPTCHA / Turnstile yet:** Planned for registration/OTP/listing forms.
10. **In-memory rate limiter lacks eviction & cross-isolate sync:** Ensure Upstash Redis credentials are configured in production.
11. **`CSP` allows `'unsafe-inline'` scripts/styles:** Required by current Next.js hydration setup without nonces.
12. **No `isActive` / ban column on `User`:** Moderation currently operates at the listing level (`approvalStatus`).
13. **Dependency CVEs requiring planned major upgrades (`npm audit --omit=dev`):** `zod < 4.6.6` (GHSA-mrhx-c7xc-m3w5, mitigated by strict length/array caps), `next`/`postcss <= 8.5.22` (build-time CSS, requires Next 16), `prisma`/`@prisma/config`/`deepmerge-ts`/`effect` (CLI/config-time, requires Prisma 8). Do not run blind `npm audit fix --force`.
