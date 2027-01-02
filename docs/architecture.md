# System Architecture & Project Overview

## 1. Product Overview

**Nivaar Marketplace** (`https://www.nivaarmarketplace.in`) is a hyperlocal, direct-owner C2C marketplace across India focused on individual end-users (18+) with zero dealers, zero brokers, and zero promoted ads.

### Supported Verticals (Implemented, All `public`)
- **Electronics** (8 categories, catalog-backed, `SALE`, fair-price estimator)
- **Furniture & Home** (9 categories, mostly catalog-backed, `SALE`)
- **Vehicles** (6 categories, catalog-backed India 2025–2026 & classic coverage, `SALE`)
- **Properties** (8 categories, spec-driven without brand/model catalog, `SALE`, `RENT`, `LEASE`, `PG`)

### High-Level Capabilities
- **Implemented:** Multi-vertical discovery feed, 7-step dynamic listing wizard, DB-driven normalized product catalog with admin review & bulk import, 7,732-entry Indian city picker with IP/GPS detection, email-first auth & 6-digit OTP verification, password reset with `tokenVersion` session revocation, explicit policy re-consent, dashboard with per-vertical quotas, multi-box floating chat & offer negotiation, moderation queue + dealer/spam heuristics, SEO (`sitemap.xml`, `robots.txt`, canonicals, `noindex`), `/api/health`, error/404 boundaries.
- **Gated / Conditional:** One-click demo auth, simulated OTP preview, internal `Feedback` DB/API (dev/demo only; prod uses `mailto:support@nivaarmarketplace.in`), Cashfree DigiLocker flow, legacy manual ID review.
- **Planned (not implemented):** MSG91 SMS OTP delivery, Supabase Realtime replacing 4s chat polling, user reviews/ratings submission UI, Turnstile/CAPTCHA bot protection, automated escrow/payments.

---

## 2. Technology Stack

| Layer | Technology | Notes |
|---|---|---|
| Framework | Next.js `15.5.x` (App Router) | Server Components + Route Handlers + Client Components |
| UI | React `19.1.x`, Tailwind CSS v4, `lucide-react` | `Manrope` + `Inter` via `next/font/google` |
| Language | TypeScript `5.9.x` (`strict: true`) | Path alias `@/* → ./src/*` |
| ORM & DB | Prisma `6.16.x`, Supabase PostgreSQL (`ap-south-1`) | Server-side only; RLS enabled with 0 public grants |
| Auth | `jose` (`HS256` JWT cookie), `crypto.scryptSync`, HMAC-SHA256 | Cookie `nivaar_session` (14d, HTTP-only, `SameSite=Lax`) |
| Validation | `zod` `3.25.x` | Schema validation + server-side dynamic spec checks |
| Email | Resend REST API | Table-based HTML/text OTP templates (`emailTemplates.ts`) |
| Storage | AWS S3 or Cloudflare R2 (`@aws-sdk/client-s3`) | Separate public photos & private invoices buckets |
| Rate Limit | Upstash Redis REST pipeline | Fixed-window; in-memory `Map` fallback |
| Geo | Vercel IP geo headers + OpenStreetMap Nominatim | Optional browser GPS reverse-geocoding (never stored) |
| Hosting | Vercel (`regions: ["bom1"]`, Mumbai) | Analytics + Speed Insights mounted in root layout |

---

## 3. System Architecture Diagram

```mermaid
flowchart TB
  subgraph Client["Browser / Mobile Web"]
    UI["Next.js App Router UI<br/>(RSC + Client Components)"]
    AppCtx["AppProvider<br/>(Auth, Toast, Multi-Chat State)"]
    ChatDock["ChatDrawer<br/>(Floating Boxes, 4s Poll)"]
  end

  subgraph Edge["Vercel Runtime (bom1)"]
    Pages["Server Pages & Metadata<br/>(/, /listings/[id], /terms, /sitemap.xml)"]
    API["40 Route Handlers<br/>(/api/**)"]
    SecHdr["Security Headers & CSP<br/>(next.config.ts)"]
    CfgCache["30s In-Memory Config Cache<br/>(marketplaceConfig.ts)"]
  end

  subgraph Data["Data & State"]
    PG[("Supabase PostgreSQL<br/>(17 prod / 18 dev tables, RLS locked)")]
    Redis[("Upstash Redis REST<br/>(or per-isolate Map fallback)")]
  end

  subgraph External["External Integrations"]
    S3["AWS S3 / Cloudflare R2<br/>(photos + private:// invoices)"]
    Resend["Resend Email API<br/>(OTP & Reset)"]
    Nom["OSM Nominatim<br/>(GPS -> City)"]
    CF["Cashfree DigiLocker<br/>(Optional / Gated)"]
    VA["Vercel Analytics &<br/>Speed Insights"]
  end

  UI --> AppCtx
  AppCtx --> ChatDock
  UI -->|HTTPS + Cookie| SecHdr
  ChatDock -->|fetch /api/chats*| API
  SecHdr --> Pages
  SecHdr --> API
  Pages --> CfgCache
  API --> CfgCache
  Pages -->|Prisma| PG
  API -->|Prisma| PG
  API --> Redis
  API --> S3
  UI -->|Presigned PUT| S3
  API --> Resend
  API --> Nom
  API --> CF
  UI --> VA
```

---

## 4. System Boundaries & Request Lifecycle

- **No `src/middleware.ts`:** Authentication, authorization, rate limiting, and env gating execute inside each API route handler and Server Component.
- **No direct browser → Supabase calls:** The browser never imports `@supabase/supabase-js` or holds Supabase keys. All DB access goes through Prisma on the server.
- **Config cache boundary:** `loadFullMarketplaceConfig()` caches verticals, categories, and spec fields for 30 seconds in process memory per serverless isolate. Admin updates call `invalidateMarketplaceConfigCache()` on the handling isolate; other isolates refresh within 30s.
- **Build-time vs runtime flags:** `NEXT_PUBLIC_*` flags (e.g., `NEXT_PUBLIC_DEMO_MODE`) are inlined during `next build`. Server-only secrets and flags are read at request time.

### Authenticated State-Changing Request Lifecycle

```mermaid
sequenceDiagram
  actor U as User Browser
  participant R as Route Handler (/api/**)
  participant RL as rateLimit.ts (Upstash / Map)
  participant A as auth.ts (jose + Prisma)
  participant DB as Supabase PostgreSQL

  U->>R: Request + HttpOnly nivaar_session cookie
  R->>RL: checkRateLimit(key, limit, windowSec)
  alt Limit exceeded
    RL-->>R: allowed = false
    R-->>U: 429 Too Many Requests
  end
  R->>A: getCurrentUser()
  A->>A: jwtVerify(HS256) -> { userId, tv }
  A->>DB: SELECT user + tokenVersion
  alt Missing user or row.tokenVersion != tv
    A-->>R: null
    R-->>U: 401 Unauthorized
  end
  R->>R: Role / emailVerified / Zod / domain validation
  R->>DB: Transactional Prisma read/write
  DB-->>R: Persisted record
  R-->>U: Redacted DTO JSON response
```

### Email OTP Verification & Password Reset Revocation

```mermaid
sequenceDiagram
  actor U as User
  participant Send as /api/auth/email-otp/send<br/>or password-reset/send
  participant Verify as /api/auth/email-otp/verify<br/>or password-reset/confirm
  participant DB as PostgreSQL (EmailOtp, User)
  participant Mail as Resend API

  U->>Send: POST { email }
  Send->>DB: Rate limit + 60s lastSentAt cooldown check
  Send->>DB: Invalidate prior unconsumed OTPs; INSERT HMAC-SHA256 hash (10m expiry)
  Send->>Mail: Send branded 6-digit OTP email (demo: simulated)
  Mail-->>Send: 200 OK (on failure: delete EmailOtp row)
  Send-->>U: 200 { ok, cooldownSec: 60, expiresMinutes: 10 }

  U->>Verify: POST { email, code, [newPassword] }
  Verify->>DB: Load latest unconsumed EmailOtp (check expiry & attempts < 5)
  Verify->>Verify: timingSafeEqual(HMAC(purpose, email, code), codeHash)
  alt Invalid code
    Verify->>DB: Increment attempts
    Verify-->>U: 400 (attemptsRemaining) or 429 (max reached)
  else Valid code
    Verify->>DB: $transaction: mark consumedAt + update User (+ tokenVersion++ on reset)
    Verify-->>U: 200 OK (cookie cleared on password reset)
  end
```

### Listing Creation & Moderation Flow

```mermaid
sequenceDiagram
  actor S as Verified Seller
  participant API as POST /api/listings
  participant CFG as marketplaceConfig.ts
  participant MOD as moderation.ts
  participant DB as PostgreSQL

  S->>API: JSON listing payload (≥2 distinct photos)
  API->>API: Auth + emailVerified + rate limit (8/h) + 24h cap (5)
  API->>CFG: Load vertical/category flags, limits & specFields
  API->>CFG: Check rolloutStage, maxActiveListings, txType, photos, maxPriceInr
  API->>CFG: Validate dynamic specs + detectSensitiveAssetIdentifier()
  API->>DB: Validate catalog IDs & check duplicate active listing
  API->>MOD: Compute fair-price band (if supported) + dealer/spam score
  alt hardReject (score >= 70, QR scam, external link)
    API-->>S: 400 Bad Request (not saved)
  else shouldHoldForReview (score >= 35, spam flag, SUSPICIOUSLY_LOW)
    API->>DB: INSERT Listing (approvalStatus=PENDING_REVIEW) [+ CatalogSubmission]
    API-->>S: 201 { listing, heldForReview: true }
  else Clean
    API->>DB: INSERT Listing (approvalStatus=APPROVED) [+ CatalogSubmission]
    API-->>S: 201 { listing, heldForReview: false }
  end
```

---

## 5. Key Architecture Decisions

| Decision | Rationale | Tradeoff / Limitation |
|---|---|---|
| Server-side Prisma only, RLS locked down | Keeps DB credentials strictly server-side and eliminates Data API surface | Cannot use Supabase client-side Realtime directly without adding scoped auth/RLS policies |
| DB-driven verticals/categories/specs | Launch/limit/modify categories from `/admin` without code redeploys | 30s per-isolate cache; UI cards still branch on some hardcoded `verticalId` checks |
| Dual `specsData` (JSONB) + `categorySpecs` (TEXT) | Backward compatibility with legacy electronics listings while enabling GIN-indexed queries | Slight write duplication until legacy column is retired |
| JWT cookie + `User.tokenVersion` | Stateless fast auth with immediate cross-device revocation on password reset | `getCurrentUser()` performs 1 primary-key lookup per protected request |
| Upstash REST + in-memory fallback | Zero-dependency local dev while supporting multi-instance prod rate limits | In-memory fallback is fixed-window per isolate and resets on cold starts |
| Separate `nivaar-dev` & `nivaar-prod` Supabase projects | Hard isolation of demo samples, feedback data, and credentials | Manual SQL migrations must be applied in order to dev then prod |
| 4-second chat polling | Simple and reliable on serverless Vercel without WebSocket infra | Higher request volume than push/Realtime at scale |

---

## 6. Assumptions & Known Architectural Limitations

- **Single intermediary MVP:** No escrow, payment gateway, logistics, or independent ownership/title/RERA verification.
- **Per-isolate config & fallback rate-limit state:** Neither propagates instantaneously across all serverless instances (Redis solves rate limits when configured).
- **Manual schema migrations:** No Prisma `migrations/` folder exists; DDL changes live in `prisma/migrations-manual/*.sql` and are applied manually via Supabase SQL/MCP after dev validation.
- **Legacy artifacts present:** `prisma/schema.sqlite.prisma`, `prisma/dev.db`, `DEPLOY.md`, unused `otpLoginSchema`/`aadhaarVerifySchema`/`MAX_ACTIVE_LISTINGS_PER_USER`/`computeFairPriceBand`, and `"nivaar-ncr"` package name remain in the repo.
- **No middleware / CSRF token:** Relies on `SameSite=Lax` cookies, JSON `Content-Type` APIs, and strict `frame-ancestors 'none'` CSP.
