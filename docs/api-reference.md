# API Reference

All **40** Route Handler files live under `src/app/api/**/route.ts`. There is no `src/middleware.ts`; every route enforces its own auth, env gates, rate limiting, and validation.

**Auth legend:**
- `none`: unauthenticated access allowed
- `session`: `getSession()` (JWT signature/expiry only — no DB `tokenVersion` check)
- `user`: `getCurrentUser()` (JWT + Postgres `tokenVersion` verification)
- `emailVerified`: `user` + `user.emailVerified === true`
- `admin`: `user` + `user.isAdmin === true`
- `env`: gated by server environment flags

**Force-dynamic routes (6):** `admin/categories`, `admin/spec-fields`, `admin/verticals`, `catalog`, `config/marketplace`, `health`.

---

## 1. Auth & Identity Routes (14 files)

| Route | Method | Auth / Env Gate | Rate Limit (`key / max / window`) | Input / Validation | Success Response | Error Codes |
|---|---|---|---|---|---|---|
| `/api/auth/register` | `POST` | `none` | `register:<ip>` / 10 / 600s | `registerSchema`: `name`, `username?`, `phone?`, `email`, `password` (8–72, letter+digit), `city`, `endUserOnly`, `ageConfirmed`, `termsAccepted`, `privacyAccepted` (all `literal(true)`) | `201` `{ user }` + sets `nivaar_session` (`tv: 0`) | `400`, `409`, `429` |
| `/api/auth/login` | `POST` | `none` | `login:<ip>` / 15 / 300s; `login-id:<raw>` / 10 / 300s | `passwordLoginSchema`: `{ identifier (min 2), password (min 1) }` (email, username, or 10-digit phone) | `200` `{ user }` + sets `nivaar_session` (`tv: tokenVersion`) | `400`, `401`, `429` |
| `/api/auth/logout` | `POST` | `none` | None | None | `200` `{ ok: true }` (clears cookie) | — |
| `/api/auth/me` | `GET` | `user` (optional) | None | None | `200` `{ user \| null }` | — |
| `/api/auth/me` | `PATCH` | `user` | None | Inline Zod: `{ city? (2–60), name? (2–60) }`; catches malformed JSON (`400`) and updates `avatarInitials` on `name` edit | `200` `{ user }` | `400`, `401` |
| `/api/auth/consent` | `POST` | `user` | `consent:<userId>` / 10 / 600s | Inline Zod: `endUserOnly`, `ageConfirmed`, `termsAccepted`, `privacyAccepted` (`literal(true)`); records `CURRENT_TERMS_VERSION = "2027-01-mv"` | `200` `{ ok: true, user }` | `400`, `401`, `429` |
| `/api/auth/email-otp/send` | `POST` | `user` | `email-otp-send:<uid>:<email>` / 5 / 900s; `email-otp-ip:<ip>` / 15 / 900s + DB 60s cooldown | `sendEmailOtpSchema`: `{ email }` (defaults to `user.email`) | `200` `{ ok, email, mode, cooldownSec: 60, expiresMinutes: 10, demoCode? }` | `400`, `401`, `409`, `429` (`retryAfterSec`), `502` |
| `/api/auth/email-otp/verify` | `POST` | `user` | `email-otp-verify:<uid>:<email>` / 15 / 900s + DB 5 attempts | `verifyEmailOtpSchema`: `{ email, code (/^\d{6}$/) }` | `200` `{ ok: true, user }` (`emailVerified: true`) | `400` (`attemptsRemaining?`), `401`, `409`, `410`, `429` |
| `/api/auth/password-reset/send` | `POST` | `none` | `pw-reset-send:<email>` / 5 / 900s; `pw-reset-ip:<ip>` / 15 / 900s + silent DB 60s cooldown | `passwordResetSendSchema`: `{ email }` | `200` `{ ok: true, message, cooldownSec: 60, expiresMinutes: 10, demoCode? }` *(uniform anti-enumeration)* | `400`, `429`, `502` |
| `/api/auth/password-reset/confirm` | `POST` | `none` | `pw-reset-confirm:<email>` / 15 / 900s; `pw-reset-confirm-ip:<ip>` / 25 / 900s + DB 5 attempts | `passwordResetConfirmSchema`: `{ email, code, newPassword }` | `200` `{ ok: true, message }` (`tokenVersion++`, cookie cleared) | `400`, `410`, `429` |
| `/api/auth/providers` | `GET` | `none` | None | None | `200` `{ emailProvider, digilockerProvider, tiers }` | — |
| `/api/auth/demo` | `POST` | `none` + `env`: `ENABLE_DEMO_AUTH==="true" && NEXT_PUBLIC_DEMO_MODE==="true"` | None | `demoLoginSchema`: `{ username }` (blocks `isAdmin`) | `200` `{ user }` + sets cookie | `400`, `403`, `404` |
| `/api/auth/digilocker/start` | `POST` | `user` + `env` (non-`disabled`; `demo` requires `NEXT_PUBLIC_DEMO_MODE==="true"`) | `digilocker-start:<uid>` / 6 / 600s | None (uses safe app origin for `redirectUrl`) | `200` `{ ok, mode, url, verificationId }` | `401`, `403`, `429`, `502` |
| `/api/auth/digilocker/callback` | `POST` | `user` + `env` (same as `start`) | `digilocker-cb:<uid>` / 8 / 600s | Inline Zod: `{ verificationId (4–100), demoLast4? (/^\d{4}$/) }` | `200` `{ user, provider }` | `400`, `401`, `403`, `409` (`AADHAAR_ALREADY_USED`), `429` |
| `/api/auth/verify-manual` | `POST` | `emailVerified` + `env`: `ENABLE_MANUAL_ID_REVIEW==="true" && NEXT_PUBLIC_DEMO_MODE!=="true" && DISABLE_REAL_ID_UPLOADS!=="true"` | `manual-kyc:<uid>` / 6 / 600s | Inline Zod: `idProofUrl` (`private://` or non-prod `/uploads/`), `idProofType` (5-option enum), `last4Hint?`, `consent: true` | `200` `{ user }` (`idReviewStatus="PENDING"`) | `400`, `401`, `403`, `429` |

---

## 2. Marketplace, Chat, Upload & Utility Routes (15 files)

| Route | Method | Auth / Env Gate | Rate Limit (`key / max / window`) | Input / Query / Validation | Success Response | Error Codes |
|---|---|---|---|---|---|---|
| `/api/config/marketplace` | `GET` | `none` (optional `user` for `isAdminView`) | None | None (`force-dynamic`, `Cache-Control: no-store`) | `200` `{ verticals, categories, specFields, isAdminView }` | `500` |
| `/api/catalog` | `GET` | `none` (optional `user` on `scope=categories`) | None | `scope` (`categories\|brands\|models\|variants`), `verticalId`, `categoryId`, `deviceTypeId`, `brandId`, `modelId`, `q` (`force-dynamic`) | `200` scoped catalog payload | `400`, `404`, `500` |
| `/api/listings` | `GET` | `none` (optional `user` for `mine`/`saved`/admin) | None | `city`, `vertical`, `category`, `transactionType`, `q`, `bill`, `warranty`, `verified`, `emailVerified`, `aadhaar`, `fresh`, `minPrice`, `maxPrice` (fail-fast non-neg int, `min<=max`, `0` valid), `specKey`/`specVal`, `specKey2`/`specVal2`, `specMinKey`/`specMinVal`, `specMaxKey`/`specMaxVal`, `storage`, `ram`, `minBattery` (50–100), `sort` (`newest\|price-asc\|price-desc`), `mine`, `saved` | `200` `{ listings }` (max 60; sensitive specs stripped) | `400` |
| `/api/listings` | `POST` | `emailVerified` (`isAdmin` bypasses caps & stage gates) | `post-listing:<uid>` / 8 / 3600s + DB `MAX_POSTS_PER_24H=5` | `createListingSchema` + DB vertical limits + catalog validation + `detectSensitiveAssetIdentifier` + `validateDynamicCategorySpecs` + duplicate check + `scanListingForSpamAndDealer` | `201` `{ listing, heldForReview, reviewReason }` | `400`, `401` (`AUTH_REQUIRED`), `403` (`EMAIL_VERIFICATION_REQUIRED`, `DEALER_LIMIT`), `409` (duplicate), `429` |
| `/api/listings/[id]` | `GET` | `none` (non-owner/admin blocked on non-`APPROVED` or hidden vertical/category) | None | Path: `id`. Increments `viewsCount` for non-owner/non-admin | `200` `{ listing }` (`includeModeration: isOwner \|\| isAdmin`) | `403`, `404` |
| `/api/listings/[id]` | `PATCH` | `user` (owner or `admin`) | DB 7-day bump cooldown (unless `admin`) | `updateListingSchema`: `{ status?, bump?, priceInr? }` (vertical `maxPriceInr` enforced; blocks `REJECTED → ACTIVE` for non-admin) | `200` `{ listing }` | `400`, `401`, `403`, `404`, `429` |
| `/api/listings/[id]` | `DELETE` | `user` (owner or `admin`) | None | Path: `id` (best-effort S3 cleanup of owned `listings/` photos & `private://invoices/` bill after DB delete) | `200` `{ ok: true }` | `401`, `403`, `404` |
| `/api/listings/[id]/save` | `POST` | `user` (visibility check for non-owner/admin) | `save:<uid>` / 60 / 600s | Path: `id` (toggle bookmark) | `200` `{ saved, likesCount }` | `401`, `404`, `429` |
| `/api/listings/[id]/report` | `POST` | `user` (non-owner; visibility check for non-admin) | `report:<uid>` / 10 / 600s | `reportListingSchema`: `{ reason, details? (<=400) }`; auto-holds at `>=2` `OPEN` reports | `200` `{ ok: true, openReports }` | `400`, `401`, `404`, `429` |
| `/api/chats` | `GET` | `user` | None | None | `200` `{ threads }` (with `lastMessage` & `otherUser`) | `401` |
| `/api/chats` | `POST` | `emailVerified` | `chat-open:<uid>` / 20 / 600s | Inline Zod: `{ listingId }` (blocks self-chat & hidden/unapproved listings) | `200` `{ threadId }` | `400`, `401`, `403` (`EMAIL_VERIFICATION_REQUIRED`), `404`, `429` |
| `/api/chats/[threadId]/messages` | `GET` | `user` (participant) | None | Path: `threadId` (no pagination) | `200` `{ messages }` | `401`, `403`, `404` |
| `/api/chats/[threadId]/messages` | `POST` | `emailVerified` (participant) | `chat-msg:<uid>` / 40 / 300s | `sendMessageSchema`: `{ body (1–1000), kind ("TEXT"\|"OFFER"), offerAmountInr? }`; checks `ACTIVE`, `negotiable`, vertical `maxPriceInr`, non-seller for offers | `201` `{ message }` (`scamFlagged` set if matched) | `400`, `401`, `403`, `404`, `409`, `429` |
| `/api/offers/[messageId]` | `PATCH` | `user` (participant, non-sender) | `offer-act:<uid>` / 30 / 300s | `updateOfferSchema`: `{ status ("ACCEPTED"\|"DECLINED") }`; `ACCEPTED` requires `ACTIVE` + `APPROVED` | `200` `{ message }` (+ inserts `SYSTEM` message) | `400`, `401`, `403`, `404`, `409`, `429` |
| `/api/pricing/suggest` | `GET` | `none` | None | Query: `category`, `brand`, `model`, `purchaseYear`, `conditionGrade`, `batteryHealth`, `billAvailable`, `warrantyActive`, `previousRepairs`, `askingPrice` | `200` `{ suggestion }` (`null` if vertical disables) | — |
| `/api/upload` | `POST` | `emailVerified` | `upload:<uid>` / 20 / 600s | `FormData`: `file` (JPEG/PNG/WebP, 1B–5MB, magic bytes checked), `purpose` (`"bill"` else `"photo"`) | `201` `{ url, storage: "cloud"\|"local" }` | `400`, `401`, `403`, `429`, `502`, `503` |
| `/api/upload/presign` | `POST` | `emailVerified` | `presign:<uid>` / 25 / 600s | Inline Zod: `{ contentType, purpose ("photo"\|"bill"), sizeBytes (1–5MB) }` | `200` `{ mode: "presigned", uploadUrl, publicUrl, key }` or `{ mode: "local" }` | `400`, `401`, `403`, `429`, `503` |
| `/api/location/detect` | `GET` | `none` | GPS only: `geo:<ip>` / 15 / 600s | Optional `lat` (-90..90), `lon` (-180..180) → OSM Nominatim (4s timeout); else Vercel IP geo headers | `200` `{ city, locality, state, source: "gps"\|"ip"\|"unavailable" }` | `400`, `429`, `502` |
| `/api/feedback` | `POST` | `none` (optional `session`) + `env`: `ENABLE_INTERNAL_FEEDBACK==="true" \|\| NEXT_PUBLIC_DEMO_MODE==="true" \|\| NODE_ENV!=="production"` | `feedback:<ip>` / 8 / 600s | Inline Zod: `{ category, message (10–1000), contact? (<=120) }` | `201` `{ ok: true, id, note }` | `400`, `404`, `429`, `500` |
| `/api/health` | `GET` | `none` | None | `force-dynamic`, `Cache-Control: no-store`, runs `SELECT 1` | `200` `{ ok: true, db: "ok", latencyMs }` | `503` `{ ok: false, db: "error" }` |

*(Note: 15 route files, 20 method rows above due to routes exporting multiple HTTP methods.)*

---

## 3. Admin Routes (11 files — ALL require `admin`; write routes rate-limited via `checkRateLimit`)

*(Rate limits: `60 / 60s` per `admin-cfg`/`admin-mod`/`admin-verify`/`admin-cat:<userId>`; `catalog/import`: `10 / 300s` per `admin-import:<userId>`. Returns `429` when exceeded.)*

| Route | Method | Auth / Env Gate | Input / Validation | Success Response | Error Codes |
|---|---|---|---|---|---|
| `/api/admin/verticals` | `GET` | `admin` | `force-dynamic` | `200` `{ verticals, categories, specFields, auditLogs (latest 25) }` | `401`, `403` |
| `/api/admin/verticals` | `PATCH` | `admin` | `updateVerticalSchema` (`minPhotos<=maxPhotos<=20`, `maxPriceInr` 1000–1e9, `maxActiveListings` 1–25) + audit log + cache invalidate | `200` `{ vertical }` | `400`, `401`, `403`, `404` |
| `/api/admin/categories` | `POST` | `admin` | Slug `id`, `verticalId`, `label`, `shortLabel`, case-insensitive uniqueness check + audit log + cache invalidate | `201` `{ category }` | `400`, `401`, `403`, `404`, `409` |
| `/api/admin/categories` | `PATCH` | `admin` | `id`, optional `label`, `shortLabel`, `isEnabled`, `rolloutStage`, `supportsCatalog`, `sortOrder` + uniqueness check + audit log | `200` `{ category }` | `400`, `401`, `403`, `404`, `409` |
| `/api/admin/spec-fields` | `POST` | `admin` | `verticalId?`/`categoryId?` (≥1 required), `fieldKey` (blocks prototype keys), `fieldType`, non-empty `options` if `select` | `201` `{ specField }` | `400`, `401`, `403`, `404` |
| `/api/admin/spec-fields` | `PATCH` | `admin` | `id`, optional `label`, `required`, `isFilterable`, `showOnCard`, `isActive`, `isSensitive`, `allowOther`, `options`, `sortOrder` | `200` `{ specField }` | `400`, `401`, `403`, `404` |
| `/api/admin/moderation` | `GET` | `admin` | None | `200` `{ queue }` (`includeModeration: true`) | `401`, `403` |
| `/api/admin/moderation/[id]` | `PATCH` | `admin` | `moderateListingSchema` (`APPROVED` → dismisses open reports; `REJECTED` → resolves open reports) | `200` `{ ok: true, approvalStatus }` | `400`, `401`, `403`, `404` |
| `/api/admin/verifications` | `GET` | `admin` | None; generates 600s signed URLs for `private://` proofs | `200` `{ requests }` | `401`, `403` |
| `/api/admin/verifications/[userId]` | `PATCH` | `admin` | Inline Zod: `{ decision ("APPROVED"\|"REJECTED"), note? }` | `200` `{ ok: true, user }` | `400`, `401`, `403`, `404` |
| `/api/admin/catalog/submissions` | `GET` | `admin` | None (latest 100 submissions + counts + duplicate hints) | `200` `{ stats, brands, submissions }` | `401`, `403` |
| `/api/admin/catalog/submissions/[id]` | `PATCH` | `admin` | `{ decision ("APPROVED"\|"REJECTED"\|"MERGED"), reviewNote?, existingBrandId?, canonicalBrandName?, canonicalModelName? }` | `200` `{ submission, brandId?, modelId?, variantId? }` | `400`, `401`, `403`, `404` |
| `/api/admin/catalog/import` | `POST` | `admin` | Inline Zod `bulkSchema` (`models` ≤500, `variants` ≤40) via `bulkImportCatalog()` | `201` `{ ok: true, summary }` | `400`, `401`, `403`, `500` |
| `/api/admin/feedback` | `GET` | `admin` + `env` (same gate as `POST /api/feedback`) | None (latest 100 rows) | `200` `{ feedback }` | `401`, `403`, `404` |

---

## Known Inconsistencies & Gaps

1. **`GET /api/listings` `mine`/`saved` return `200 []`** when unauthenticated rather than `401`.
2. **Spec numeric filtering runs in JS after `take: 60`**, so `specMin`/`specMax` can miss valid listings outside the top 60 sorted rows.
3. **`POST /api/feedback`** uses `getSession()` (no `tokenVersion` check) and allows optional unauthenticated writes when enabled.
4. **No rate limits** on read-only `/api/admin/**` GETs, `auth/demo`, `auth/me`, `listings/[id]` `PATCH`/`DELETE`, `catalog`, `pricing/suggest`, or `location/detect` IP path.
5. **`POST /api/chats` & `POST /api/chats/[threadId]/messages`** do not block opening chats or texting on `SOLD` listings; `kind: "OFFER"` accepts omitted `offerAmountInr` (`null`).
6. **`PATCH /api/offers/[messageId]`** does not check `emailVerified` and does not auto-transition the listing to `RESERVED` on `ACCEPTED`.
7. **`PATCH /api/listings/[id]`** does not re-check `emailVerified` or `maxActiveListings` when changing `SOLD` → `ACTIVE`.
8. **`GET /api/catalog?scope=variants`** does not check `model.isActive` or `model.status === "APPROVED"`.
9. **Consent version (`CURRENT_TERMS_VERSION`)** is recorded in `register` and `consent`, but **not enforced** as a hard gate on API mutation routes.
10. **No endpoint serves `Listing.billUrl`:** `getPrivateInvoiceSignedUrl()` is only called for `User.idProofUrl` in `GET /api/admin/verifications`.
