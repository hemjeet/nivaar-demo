# Business Logic & Domain Rules

---

## 1. Marketplace Verticals & Category Hierarchy

Live production configuration (`nivaar-prod` & `nivaar-dev`, verified): **4 verticals**, **31 active categories**, **78 device types**, **291 brands**, **620 brand-category links**, **917 models**, **2,400 variants**, **138 spec fields**.

| Vertical `id` | Live Stage | Seed Default Stage | Active Limit / User | Min / Max Photos | Max Price (`₹`) | Transaction Types | Price Est. | Condition Grade | Year Min | Categories |
|---|---|---|---:|---:|---:|---|---|---|---|---:|
| `electronics` | `public` | `public` | 3 | 2 / 6 | `2,000,000` (₹20L) | `SALE` | Yes | Yes | 2015 | 8 |
| `furniture-home` | `public` | `admin_only` | 5 | 2 / 8 | `1,500,000` (₹15L) | `SALE` | No | Yes | 2000 | 9 |
| `vehicles` | `public` | `admin_only` | 2 | 2 / 10 | `20,000,000` (₹2Cr) | `SALE` | No | Yes | 1995 | 6 |
| `properties` | `public` | `admin_only` | 2 | 2 / 12 | `500,000,000` (₹50Cr) | `SALE`, `RENT`, `LEASE`, `PG` | No | No | 1950 | 8 |

**Categories (all `public`, unique case-insensitive `shortLabel`):**
- **Electronics (all catalog-backed):** `phones`, `laptops`, `pc`, `desktops`, `audio`, `cameras`, `gaming`, `appliances`
- **Furniture & Home (`home-decor` has no catalog):** `sofas-seating`, `beds-mattresses`, `tables-dining`, `chairs`, `wardrobes-storage`, `office-furniture`, `home-decor`, `outdoor-furniture`, `kitchen-furniture`
- **Vehicles (`vehicle-parts-accessories` has no catalog):** `cars`, `motorcycles`, `scooters`, `bicycles`, `commercial-vehicles` (`shortLabel: "Commercial Vehicles"`), `vehicle-parts-accessories`
- **Properties (all spec-only, no brand/model catalog):** `apartments-flats`, `independent-houses`, `villas`, `pg-shared`, `land-plots`, `commercial-spaces` (`shortLabel: "Commercial Spaces"`), `office-spaces`, `warehouses`

**Catalog hierarchy:** `MarketplaceVertical → CatalogCategory → CatalogDeviceType → CatalogBrand (via CatalogBrandCategory) → CatalogModel → CatalogVariant`. Users can choose `"Other / Not Listed"` for brand, model, or variant; custom brand/model entries create a `CatalogSubmission` (`PENDING`) for admin Approve/Merge/Reject without polluting the master catalog.

---

## 2. Feature Flags & Visibility Rules (`src/lib/marketplaceConfig.ts`)

`RolloutStage`: `"off" | "admin_only" | "beta" | "public"` (unknown values coerce to `"off"`).

`isStageVisible(id, isEnabled, stage, isAdmin)` evaluates in order:
1. If `DISABLED_VERTICALS` env contains `id` (lowercase) → **`false` (overrides even admins)**
2. If `!isEnabled || stage === "off"` → `false`
3. If `stage === "public" || stage === "beta"` → `true`
4. If `stage === "admin_only"` → `isAdmin`
5. Otherwise → `false`

Changes made in `/admin` (`AdminVerticalsTab`) log before/after snapshots to `ConfigAuditLog` and invalidate the local 30s cache (`CACHE_TTL_MS = 30_000`).

---

## 3. Dynamic Specifications & Validation

`resolveSpecFieldsForCategory()` loads vertical-shared `CategorySpecField` rows, then overrides matching `fieldKey` entries with category-specific rows, sorted by `sortOrder`.

`validateDynamicCategorySpecs()` enforces:
- Max `35` keys; blocks `__proto__`, `constructor`, `prototype`
- Rejects unknown keys
- Validates `number`/`year` bounds (`min`/`max`), `select` allowed options (unless `allowOther`), select length ≤80, text length ≤`validation.maxLen` (default 220)
- Runs `detectSensitiveAssetIdentifier()` across all values
- **Seeded verticals:** Electronics (4 required specs/category), Furniture (6 vertical-shared specs), Vehicles (motorized: `fuelType`, `kmDriven`, `ownershipCount`, `registrationState` 2-letter RTO/`BH`, `insuranceStatus`, `pucValid`, `hypothecationStatus`, `serviceHistory` + `transmission` on cars/commercial; plus bicycles & parts; `sell/page.tsx` also captures optional free-text `engineCc`), Properties (residential/PG/land/commercial specs + optional seller-declared `reraId`).
- **Gap:** `multiselect` and `boolean` types are allowed in `/api/admin/spec-fields` but lack dedicated validation branches in `validateDynamicCategorySpecs()`.

---

## 4. Listing Validation, Quotas & Caps

- **Active listing quota (`POST /api/listings`):** Counts `status IN ('ACTIVE','RESERVED')` AND `approvalStatus IN ('APPROVED','PENDING_REVIEW')` per `verticalId` against `MarketplaceVertical.maxActiveListings` (`isAdmin` exempt). *(`MAX_ACTIVE_LISTINGS_PER_USER = 3` in `moderation.ts` is unused legacy.)*
- **Posting rate limit:** `8 / hour` via `rateLimit.ts` + **`MAX_POSTS_PER_24H = 5`** in Postgres (`isAdmin` exempt).
- **Duplicate check:** Exact `(sellerId, verticalId, brand, model, storage)` with `status="ACTIVE"` and `approvalStatus IN ('APPROVED','PENDING_REVIEW')` returns `409`.
- **Photos:** `createListingSchema` requires **2–12** photos with **≥2 distinct URLs**, further bounded by vertical `minPhotos` / `maxPhotos` *(mismatch: admin UI allows `maxPhotos` up to 20)*.
- **Price bounds:** `validators.ts` min `₹100` *(client `sell/page.tsx` enforces `₹500`)*; max enforced against `MarketplaceVertical.maxPriceInr`. Feed filter treats blank as unset, `0` as valid, requires non-negative integers and `minPrice <= maxPrice`.
- **Fair bump cooldown:** **`BUMP_COOLDOWN_DAYS = 7`** (`429` for non-admins). Freshness badges (`flash` <60m, `today` <24h) strictly read `createdAt`, never `bumpedAt`.

---

## 5. Listing Lifecycle & Moderation State Diagram

```mermaid
stateDiagram-v2
  [*] --> APPROVED: POST /api/listings (clean)
  [*] --> PENDING_REVIEW: dealerScore>=35, spam flag, or SUSPICIOUSLY_LOW
  [*] --> HardRejected400: dealerScore>=70, QR scam, or external link

  APPROVED --> PENDING_REVIEW: >=2 OPEN community reports
  PENDING_REVIEW --> APPROVED: Admin Approve (dismisses open reports)
  PENDING_REVIEW --> REJECTED: Admin Reject (resolves open reports)
  APPROVED --> REJECTED: Admin Reject
  REJECTED --> PENDING_REVIEW: Admin re-queue
  REJECTED --> APPROVED: Admin Approve

  state "Seller Availability Status" as Avail {
    ACTIVE --> RESERVED: Owner/Admin PATCH
    RESERVED --> ACTIVE: Owner/Admin PATCH
    ACTIVE --> SOLD: Owner/Admin PATCH
    RESERVED --> SOLD: Owner/Admin PATCH
    SOLD --> ACTIVE: Owner/Admin PATCH (blocked if REJECTED)
  }
```

- **Visibility:** Public feed (`/` & `GET /api/listings`) shows `status != "SOLD"` AND `approvalStatus = "APPROVED"` AND `seller.emailVerified = true` AND visible vertical/category. SEO indexing (`sitemap.ts` & `generateMetadata`) is stricter and requires `status === "ACTIVE"`.
- **Heuristic moderation (`src/lib/moderation.ts`):** Scans `title + description + defectsNote` against base dealer patterns, vehicle dealer/illegal RC patterns (`80` pts), property broker/visit-fee patterns (`80` pts), furniture factory/advance-mover patterns (`80` pts), and spam patterns (Indian phone, WhatsApp/Telegram/DM, QR/advance token, external URLs, repeated chars). `hardReject` ≥70 or QR scam or external link; `shouldHoldForReview` ≥35 or any spam flag or `SUSPICIOUSLY_LOW`.
- **Note:** In-chat scam keyword warning (`constants.ts` `SCAM_REGEX`) differs slightly from listing `SPAM_PATTERNS`.

---

## 6. Fair-Price Estimator (`src/lib/pricing.ts`)

Runs **only** when `MarketplaceVertical.supportsPriceEstimate === true` (currently `electronics` only).
- Uses 24 curated `MODEL_BENCHMARKS` + `CATEGORY_FALLBACK` (`phones: 45k`, `laptops: 60k`, `pc: 36k`, `desktops: 28k`, `audio: 20k`, `cameras: 55k`, `gaming: 38k`, `appliances: 22k`).
- Blends `0.55 * benchmark + 0.45 * marketCompsMid` when comparable approved listings exist (`source: "MARKET_COMPS"`).
- Applies age, condition, battery, bill, warranty, and repair multipliers; outputs `low` (`0.9x`), `high` (`1.1x`), and verdict (`< 0.72 * low` → `SUSPICIOUSLY_LOW`, `> 1.15 * high` → `ABOVE_MARKET`, else `FAIR`).
- *Note: `computeFairPriceBand()` in `src/lib/constants.ts` is unused legacy code with divergent constants.*

---

## 7. Verification Semantics & Policy Versioning

- **Email Verified (MVP requirement):** Confirms control of an email inbox only. Does **not** verify government ID, vehicle ownership, title deeds, or RERA registration.
- **Seller-declared attributes:** `Invoice Declared`, warranty notes, condition grades, repair history, RC/ownership status, and property `RERA ID` are strictly seller-declared.
- **Optional / Planned tiers:** SMS OTP (MSG91 — planned) and DigiLocker Aadhaar (Cashfree — gated/optional) are never mandatory in MVP.
- **Policy version:** `CURRENT_TERMS_VERSION = "2027-01-mv"` (`src/lib/constants.ts`). Existing accounts missing any of `termsVersion`, `termsAcceptedAt`, `privacyAcceptedAt`, `age18ConfirmedAt`, or `endUserConfirmedAt` see `ReconsentBanner` prompting explicit 4-checkbox confirmation via `POST /api/auth/consent`.
- **Indian city dataset (`indiaCitiesData.json`):** **36** States/UTs, **7,732** city records, **7,531** unique names. *(Known bug: `MEETUP_ZONES` keys `"Ahmedabad"` while the dataset normalizes to `"Ahmadabad"`, causing fallback to `DEFAULT_MEETUP_ZONES`.)*
