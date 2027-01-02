# Database Design

**Engine:** PostgreSQL (Supabase, `ap-south-1`) · **ORM:** Prisma `6.16.x`
**Active Schema:** [`prisma/schema.prisma`](../prisma/schema.prisma) (identical to [`prisma/schema.postgresql.prisma`](../prisma/schema.postgresql.prisma))

> **Schema drift note:** [`prisma/schema.sqlite.prisma`](../prisma/schema.sqlite.prisma) (162 lines) is an outdated legacy SQLite schema missing `emailVerified`, `tokenVersion`, consent columns, `verticalId`, `specsData`, `EmailOtp`, `Feedback`, multi-vertical config tables, and normalized catalog tables. Do not use it for production or new migrations.

**Table count:** **17** in `nivaar-prod` · **18** in `nivaar-dev` (`Feedback` exists in dev only).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
  User ||--o{ Listing : "sells"
  User ||--o{ SavedListing : "bookmarks"
  User ||--o{ ChatThread : "buyer"
  User ||--o{ ChatThread : "seller"
  User ||--o{ Message : "sends"
  User ||--o{ Report : "files"

  MarketplaceVertical ||--o{ CatalogCategory : "contains"
  MarketplaceVertical ||--o{ CategorySpecField : "defines shared"
  MarketplaceVertical ||--o{ Listing : "classifies"

  CatalogCategory ||--o{ CatalogDeviceType : "subdivides"
  CatalogCategory ||--o{ CategorySpecField : "overrides"

  CatalogDeviceType ||--o{ CatalogBrandCategory : "allows"
  CatalogBrand ||--o{ CatalogBrandCategory : "linked to"
  CatalogDeviceType ||--o{ CatalogModel : "has"
  CatalogBrand ||--o{ CatalogModel : "owns"
  CatalogModel ||--o{ CatalogVariant : "variants"

  Listing ||--o{ SavedListing : "saved in"
  Listing ||--o{ ChatThread : "discussed in"
  Listing ||--o{ Report : "flagged by"
  ChatThread ||--o{ Message : "contains"
```

Standalone tables (no Prisma foreign-key relations): `EmailOtp`, `Feedback` (dev-only), `ConfigAuditLog`, `CatalogSubmission`.

---

## 2. Tables & Columns

### 2.1 Core User & Marketplace Tables

#### `User`
| Column | Type | Null / Default | Constraints / Notes |
|---|---|---|---|
| `id` | `String` | PK, `cuid()` | Primary key |
| `name` | `String` | NOT NULL | Full name |
| `username` | `String` | NOT NULL | `@unique` (auto-generated on email signup if omitted) |
| `phone` | `String?` | NULL | `@unique` (optional since minimal email-first signup) |
| `email` | `String?` | NULL | `@unique` (lowercased in app) |
| `passwordHash` | `String?` | NULL | `salt:scrypt64Hex` |
| `city` | `String` | `"Delhi"` | Canonical Indian city name |
| `avatarInitials` | `String` | NOT NULL | 2-char initials (not auto-updated on `PATCH /api/auth/me`) |
| `phoneVerified` | `Boolean` | `false` | Legacy/future SMS OTP flag |
| `emailVerified` | `Boolean` | `false` | Required to post, upload, chat, message |
| `emailVerifiedAt` | `DateTime?` | NULL | Timestamp of verification |
| `endUserConfirmedAt` | `DateTime?` | NULL | Mandatory individual end-user declaration |
| `age18ConfirmedAt` | `DateTime?` | NULL | Mandatory 18+ declaration |
| `termsAcceptedAt` | `DateTime?` | NULL | Terms acceptance timestamp |
| `privacyAcceptedAt` | `DateTime?` | NULL | Privacy Policy acceptance timestamp |
| `termsVersion` | `String?` | NULL | e.g. `"2027-01-mv"` |
| `idVerified` | `Boolean` | `false` | Optional/legacy ID flag (not required for MVP) |
| `aadhaarVerified` | `Boolean` | `false` | Optional/legacy DigiLocker or manual ID flag |
| `aadhaarLast4` | `String?` | NULL | Masked last 4 digits only |
| `aadhaarHash` | `String?` | NULL | `@unique`, HMAC-SHA256 dedupe hash |
| `aadhaarVerifiedAt` | `DateTime?` | NULL | Verification timestamp |
| `idProofUrl` | `String?` | NULL | `private://...` key for manual review |
| `idProofType` | `String?` | NULL | Document type string |
| `idReviewStatus` | `String` | `"NONE"` | `NONE \| PENDING \| APPROVED \| REJECTED` |
| `idReviewNote` | `String?` | NULL | Admin review note |
| `tokenVersion` | `Int` | `0` | **P0 CHECK `>= 0`**; incremented on password reset to revoke JWTs |
| `isAdmin` | `Boolean` | `false` | Admin console & moderation bypass |
| `accountType` | `String` | `"END_USER"` | End-user only |
| `responseRate` | `Int` | `95` | Display metric |
| `dealsCount` | `Int` | `0` | Display metric |
| `rating` | `Float` | `4.8` | Display metric (no review submission UI yet) |
| `reviewsCount` | `Int` | `0` | Display metric |
| `createdAt` | `DateTime` | `now()` | Account creation |

#### `Listing`
| Column | Type | Null / Default | Constraints / Notes |
|---|---|---|---|
| `id` | `String` | PK, `cuid()` | Primary key |
| `sellerId` | `String` | NOT NULL | FK → `User.id` (`ON DELETE CASCADE`) |
| `verticalId` | `String` | `"electronics"` | FK → `MarketplaceVertical.id` (`ON DELETE RESTRICT`) |
| `transactionType` | `String` | `"SALE"` | **P0 CHECK `IN ('SALE','RENT','LEASE','PG')`** |
| `ownerDeclaration` | `String` | `"INDIVIDUAL_OWNER"` | `INDIVIDUAL_OWNER \| AUTHORIZED_OWNER` |
| `title` / `description` | `String` | NOT NULL | Standardized title & free-text description |
| `category` | `String` | NOT NULL | Category ID slug (no DB FK constraint — validated in app) |
| `deviceType` / `storage` / `ram` / `color` | `String` | `""` | Structured product fields |
| `brand` / `model` | `String` | NOT NULL | Brand & model text |
| `catalogBrandId` / `catalogModelId` / `catalogVariantId` | `String?` | NULL | Soft references (no DB FK constraints) |
| `customEntry` | `Boolean` | `false` | `true` if user entered custom brand/model |
| `purchaseYear` | `Int` | NOT NULL | Purchase / model / registration year |
| `categorySpecs` | `String` | `"{}"` | Legacy JSON text copy (dual-written) |
| `specsData` | `Json` | `"{}"` | Preferred JSONB spec map (**GIN indexed** in Postgres) |
| `priceInr` | `Int` | NOT NULL | **P0 CHECK `>= 0`** |
| `fairLowInr` / `fairHighInr` | `Int` | NOT NULL | `0` when vertical disables price estimate |
| `priceVerdict` | `String` | `"FAIR"` | `SUSPICIOUSLY_LOW \| FAIR \| ABOVE_MARKET` |
| `negotiable` | `Boolean` | `true` | Enables/disables offers |
| `conditionGrade` | `String` | NOT NULL | `Like New \| Good \| Fair` |
| `batteryHealth` | `Int?` | NULL | Electronics optional (50–100) |
| `billAvailable` / `boxAvailable` / `warrantyActive` | `Boolean` | `false` | Seller-declared flags |
| `billUrl` | `String?` | NULL | `private://...` key (always nulled on DTOs) |
| `warrantyNote` | `String` | `"Expired"` | Free text |
| `imeiMasked` / `imeiChecked` | `String` / `Boolean` | `""` / `false` | Serial/IMEI last 4 masked on serialization |
| `screenCondition` / `bodyCondition` | `String` | `"Flawless"` / `"Clean"` | Condition fields |
| `portsOk` / `previousRepairs` | `Boolean` | `true` / `false` | Condition flags |
| `defectsNote` | `String` | `"None disclosed"` | Free text disclosure |
| `endUserDeclared` | `Boolean` | `true` | Mandatory seller declaration |
| `city` / `locality` / `meetupZone` | `String` | NOT NULL | Broad location (`meetupZone` may be empty) |
| `photosJson` | `String` | `"[]"` | JSON array of URLs (≥2 distinct required in app) |
| `status` | `String` | `"ACTIVE"` | `ACTIVE \| RESERVED \| SOLD` |
| `approvalStatus` | `String` | `"APPROVED"` | `APPROVED \| PENDING_REVIEW \| REJECTED` |
| `moderationNote` | `String` | `""` | Stripped for non-owner/non-admin |
| `dealerFlagScore` | `Int` | `0` | Heuristic score (stripped for public) |
| `spamFlagsJson` | `String` | `"[]"` | JSON array (stripped for public) |
| `viewsCount` | `Int` | `0` | Incremented on non-owner/non-admin `GET` |
| `bumpedAt` / `createdAt` / `updatedAt` | `DateTime` | `now()` / `@updatedAt` | Freshness uses `createdAt`; feed sorts by `bumpedAt` |

Indexes: `sellerId`, `category`, `city`, `status`, `approvalStatus`, `bumpedAt`, composite `Listing_vertical_feed_idx (verticalId, category, approvalStatus, status, bumpedAt DESC)`, and Postgres-only GIN index `Listing_specsData_gin_idx` on `specsData`.

#### `SavedListing`, `ChatThread`, `Message`, `Report`, `EmailOtp`, `Feedback`
- **`SavedListing`**: Composite PK `(userId, listingId)` (FKs CASCADE), `createdAt`, index `(listingId)`.
- **`ChatThread`**: `id` PK, `listingId` (CASCADE), `buyerId` (CASCADE), `sellerId` (CASCADE), `createdAt`, `updatedAt`. Unique `(listingId, buyerId)`. Indexes `(buyerId)`, `(sellerId)`.
- **`Message`**: `id` PK, `threadId` (CASCADE), `senderId` (CASCADE), `body`, `kind` (`TEXT | OFFER | SYSTEM`), `offerAmountInr?`, `offerStatus?` (`PENDING | ACCEPTED | DECLINED`), `scamFlagged` (`false`), `createdAt`. Indexes `(threadId, createdAt)`, `(senderId)`.
- **`Report`**: `id` PK, `listingId` (CASCADE), `reporterId` (CASCADE), `reason` (`DEALER | SPAM | SCAM | WRONG_PRICE | MISSING_SPECS`), `details`, `status` (`OPEN | RESOLVED | DISMISSED`), `createdAt`. Unique `(listingId, reporterId)`. Index `(reporterId)`.
- **`EmailOtp`**: `id` PK, `email`, `userId?`, `codeHash` (HMAC-SHA256), `expiresAt`, `attempts` (`0`), `consumedAt?`, `lastSentAt`, `createdAt`. Index `(email, createdAt)`. *(No `purpose` column — see [security-privacy.md](./security-privacy.md).)*
- **`Feedback`** *(present in `nivaar-dev` only)*: `id` PK, `category` (`ux | bug | feature | other`), `message`, `contact`, `userId?`, `createdAt`. Index `(createdAt)`.

### 2.2 Multi-Vertical Config & Audit Tables

- **`MarketplaceVertical`**: `id` PK (slug), `slug` `@unique`, `label`, `shortLabel`, `description`, `iconKey`, `sortOrder`, `isEnabled`, `rolloutStage` (**P0 CHECK `IN ('off','admin_only','beta','public')`**), `maxActiveListings` (`3`), `minPhotos` (`2`), `maxPhotos` (`6`), `maxPriceInr` (`2000000`), `transactionTypes` (`Json`, default `["SALE"]`), `supportsPriceEstimate` (`false`), `cardLayout`, `safetyNotice`, `configJson`, timestamps.
- **`CatalogCategory`**: `id` PK (slug), `slug` `@unique`, `verticalId` FK → `MarketplaceVertical` (`RESTRICT`), `label`, `shortLabel` (**P1 Postgres partial unique index `CatalogCategory_shortLabel_lower_key` on `lower("shortLabel") WHERE "isActive" = true`**), `description`, `iconKey`, `sortOrder`, `isActive`, `isEnabled`, `rolloutStage` (**P0 CHECK `IN ('off','admin_only','beta','public')`**), `supportsCatalog`, `formConfigJson`. Index `(verticalId)`.
- **`CategorySpecField`**: `id` PK, `verticalId?` FK (`CASCADE`), `categoryId?` FK (`CASCADE`), `fieldKey`, `label`, `placeholder`, `fieldType` (`text|number|select|multiselect|boolean|year`), `optionsJson`, `unit`, `required`, `isFilterable`, `filterType` (`exact|min|max|range`), `showOnCard`, `cardOrder`, `specGroup`, `validationJson`, `isSensitive`, `allowOther`, `sortOrder`, `isActive`, timestamps. Indexes `(categoryId, isActive, sortOrder)`, `(verticalId, isActive, sortOrder)`.
- **`ConfigAuditLog`**: `id` PK, `actorUserId`, `entityType`, `entityId`, `action`, `beforeJson`, `afterJson`, `createdAt`. Indexes `ConfigAuditLog_entity_idx (entityType, entityId, createdAt DESC)`, `ConfigAuditLog_actor_idx (actorUserId, createdAt DESC)`.

### 2.3 Normalized Product Catalog Tables

- **`CatalogDeviceType`**: `id` PK, `categoryId` FK (`CASCADE`), `slug`, `label`, `specKey`, `hasScreen`, `hasBattery`, `sortOrder`, `isActive`. Unique `(categoryId, slug)`. Index `(categoryId)`.
- **`CatalogBrand`**: `id` PK, `name`, `normalizedName` `@unique`, `status` (`APPROVED|PENDING|REJECTED`), `isRegional`, `isActive`, `createdAt`. Index `(status)`.
- **`CatalogBrandCategory`**: Composite PK `(brandId, deviceTypeId)` (both `CASCADE`). Index `(deviceTypeId)`.
- **`CatalogModel`**: `id` PK, `deviceTypeId` FK (`CASCADE`), `brandId` FK (`CASCADE`), `name`, `normalizedName`, `status`, `defaultSpecsJson`, `isActive`, `createdAt`. Unique `(deviceTypeId, brandId, normalizedName)`. Indexes `(deviceTypeId, brandId)`, `(brandId)`, `(status)`.
- **`CatalogVariant`**: `id` PK, `modelId` FK (`CASCADE`), `label`, `storage`, `ram`, `colorsJson`, `specsJson`, `isActive`. Index `(modelId)`.
- **`CatalogSubmission`**: `id` PK, `kind` (`BRAND|MODEL|BRAND_AND_MODEL`), `verticalId?`, `categoryId`, `deviceTypeId`, `brandId?`, `brandName`, `normalizedBrandName`, `modelName`, `normalizedModelName`, `storage`, `ram`, `color`, `listingId?`, `submittedById?`, `status` (`PENDING|APPROVED|REJECTED|MERGED`), `reviewNote`, `reviewedAt?`, `createdAt`. Indexes `(status, createdAt)`, `(normalizedBrandName, normalizedModelName)`.

### 2.4 Postgres-Only Indexes & P0 CHECK Constraints (Outside Prisma Schema Syntax)

- `Listing_specsData_gin_idx` — `CREATE INDEX ... ON public."Listing" USING gin ("specsData")`
- `CatalogCategory_shortLabel_lower_key` — `CREATE UNIQUE INDEX ... ON public."CatalogCategory" (lower("shortLabel")) WHERE ("isActive" = true)`
- `User_tokenVersion_nonneg_chk` — `"tokenVersion" >= 0`
- `Listing_priceInr_nonneg_chk` — `"priceInr" >= 0`
- `Listing_transactionType_chk` — `"transactionType" IN ('SALE', 'RENT', 'LEASE', 'PG')`
- `MarketplaceVertical_rolloutStage_chk` — `"rolloutStage" IN ('off', 'admin_only', 'beta', 'public')`
- `CatalogCategory_rolloutStage_chk` — `"rolloutStage" IN ('off', 'admin_only', 'beta', 'public')`

---

## 3. Manual Migration History

The repository uses [`prisma/migrations-manual/`](../prisma/migrations-manual/) rather than Prisma Migrate's `_prisma_migrations` history:

| Script | Rollback | Applied On | Summary |
|---|---|---|---|
| Earlier multi-category & catalog schema DDL | — | `nivaar-dev` & `nivaar-prod` | Added multi-vertical config, `specsData` + GIN index, normalized catalog tables, `EmailOtp`, consent columns *(not stored as standalone SQL files in repo)* |
| [`p0_security_hardening.sql`](../prisma/migrations-manual/p0_security_hardening.sql) | [`p0_security_hardening_rollback.sql`](../prisma/migrations-manual/p0_security_hardening_rollback.sql) | `nivaar-dev` & `nivaar-prod` | Added `User.tokenVersion`, 5 CHECK constraints, enabled RLS on all public tables, revoked `anon`/`authenticated`/`PUBLIC` grants, tightened `postgres` default privileges |
| [`p1_multi_vertical_ux.sql`](../prisma/migrations-manual/p1_multi_vertical_ux.sql) | [`p1_multi_vertical_ux_rollback.sql`](../prisma/migrations-manual/p1_multi_vertical_ux_rollback.sql) | `nivaar-dev` & `nivaar-prod` | Renamed duplicate `shortLabel = "Commercial"` → `"Commercial Vehicles"` & `"Commercial Spaces"`; added `CatalogCategory_shortLabel_lower_key` |
| [`p2_rls_auto_enable.sql`](../prisma/migrations-manual/p2_rls_auto_enable.sql) | [`p2_rls_auto_enable_rollback.sql`](../prisma/migrations-manual/p2_rls_auto_enable_rollback.sql) | `nivaar-dev` (already present) / pending `nivaar-prod` | Adds `public.rls_auto_enable()` event trigger (`ensure_rls`) with restricted `search_path` and revokes `EXECUTE` from `anon`/`authenticated`/`PUBLIC` |
| [`backup_queries.sql`](../prisma/migrations-manual/backup_queries.sql) | Read-only | Pre-migration snapshot | Captures row counts, verticals, and categories JSON prior to prod DDL |

---

## 4. Supabase RLS & Access Boundaries

- **RLS state:** Enabled on **all 17** public tables in `nivaar-prod` and **all 18** public tables in `nivaar-dev`.
- **Policies:** **0** RLS policies exist (`rls_policies_count = 0`). Combined with zero SQL grants, this forms a **default-deny posture** against the Supabase PostgREST Data API (`anon` and `authenticated` roles).
- **Server connection:** Next.js connects exclusively via Prisma (`DATABASE_URL` pooled / `DIRECT_URL` direct) using the privileged server role, which bypasses RLS.
- **Default privileges:** `ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public REVOKE ALL ... FROM anon, authenticated, PUBLIC` prevents auto-grants on future `postgres`-owned objects.
- **Residual risk:** Superuser-owned `supabase_admin` default ACLs cannot be revoked from `postgres`; re-run Supabase Security Advisors after creating new tables via Dashboard/extensions.
- **Expected Advisor `INFO` notices:** `rls_enabled_no_policy` (17 prod / 18 dev) is expected by design; `unused_index` (13 prod / 15 dev) reflects low early traffic.
