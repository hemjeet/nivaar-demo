# Frontend Architecture

Next.js 15 App Router with React 19, Tailwind CSS v4, `Manrope` (headings/prices) + `Inter` (body) via `next/font/google`, and `lucide-react` icons.

---

## 1. App Router Pages, Layouts & SEO Metadata (`src/app/**`)

| Route | File | Mode | Title / Canonical / Robots | Role |
|---|---|---|---|---|
| Root shell | `layout.tsx` | Server | Template `%s \| Nivaar Marketplace`; `metadataBase`=`NEXT_PUBLIC_APP_URL`; OG/Twitter; demo=`noindex,nofollow` | Fonts, skip link (`#main-content`), Demo banner, sticky `Navbar`, footer w/ `DemoFeedbackButton`, Vercel Analytics & Speed Insights |
| `/` | `page.tsx` | Server (`force-dynamic`) | `canonical: "/"` | SSR top 40 non-`SOLD`, `APPROVED`, verified, visible listings + `<MarketplaceFeed>` |
| `/listings/[id]` | `listings/[id]/page.tsx` | Server (`force-dynamic`) | `noindex` if demo, `demo-*`, non-`ACTIVE`, non-`APPROVED`, unverified seller, or hidden vertical/category; else `canonical: /listings/<id>` + OG article w/ first `https://` photo | Visibility gate + `<ListingDetailClient>` (`includeModeration: isOwner \|\| isAdmin`) |
| `/sell` | `sell/page.tsx` + `sell/layout.tsx` | Client / layout | `Post a Listing`, `noindex,nofollow` | 7-step listing wizard gated on auth + `emailVerified` |
| `/dashboard` | `dashboard/page.tsx` + `dashboard/layout.tsx` | Client / layout | `Dashboard`, `noindex,nofollow` | Profile header (masked email toggle, Settings menu), `ReconsentBanner`, 3 KPI cards, 2×2 vertical quota progress bars, pill tabs (`My listings`, `Saved listings`, `Active chats`) |
| `/messages` | `messages/page.tsx` + `messages/layout.tsx` | Client / layout | `Messages`, `noindex,nofollow` | Full-page multi-thread inbox w/ 4s polling, offers, quick chips |
| `/verify` | `verify/page.tsx` + `verify/layout.tsx` | Client / layout | `Trust & Verification`, `canonical: "/verify"`, demo=`noindex` | 6-digit Email OTP flow + optional/planned tiers |
| `/trust` | `trust/page.tsx` | Server (`force-dynamic`) | Redirects to `/verify` | Legacy alias *(note: App Router streaming redirect returns HTTP `200` client/meta redirect in probe; omitted from `robots.ts` allow list)* |
| `/admin` | `admin/page.tsx` + `admin/layout.tsx` | Client / layout | `Admin`, `noindex,nofollow` | Admin console (`listings`, `verifications`, `feedback` hidden on 404, `catalog`, `verticals`) |
| `/terms` | `terms/page.tsx` | Server (`force-dynamic`) | `Terms of Service`, `canonical: "/terms"`, demo=`noindex` | Multi-vertical terms (`2027-01-mv`); live DB vertical limit table w/ fallback |
| `/privacy` | `privacy/page.tsx` | Server | `Privacy Policy`, `canonical: "/privacy"`, demo=`noindex` | Privacy disclosures (`2027-01-mv`, RTO/VIN/property/Nominatim/invoices) |
| `/robots.txt` | `robots.ts` | Metadata route | Demo: `Disallow: /`. Prod: allow public routes, disallow `/admin`, `/dashboard`, `/messages`, `/sell`, `/api/`, links `sitemap.xml` | Crawler directives |
| `/sitemap.xml` | `sitemap.ts` | Route (`force-dynamic`) | Demo: `[]`. Prod: static 4 + up to 5,000 `ACTIVE`, `APPROVED`, verified, public, non-`demo-*` listings | Dynamic XML sitemap |
| Loading / Error / 404 | `loading.tsx`, `listings/[id]/loading.tsx`, `error.tsx`, `not-found.tsx` | Server / Client (`error.tsx`) | — | Skeletons, branded recovery logging `error.digest` only, 404 page |

> **OG image note:** `layout.tsx` does not currently configure a default `openGraph.images` thumbnail. Listing pages set `openGraph.images` from the first `https://` listing photo when available.

---

## 2. Component Hierarchy (`src/components/` — 13 components)

```mermaid
flowchart TD
  Root["layout.tsx"] --> AP["AppProvider<br/>(Auth, Modal, Toast, Multi-Chat State)"]
  AP --> Nav["Navbar"]
  AP --> Main["Page Routes"]
  AP --> Foot["Footer + DemoFeedbackButton"]
  AP --> CD["ChatDrawer<br/>(InboxWindow + FloatingChatWindow × N)"]

  Main --> MF["MarketplaceFeed"]
  MF --> CS["CitySelect"]
  MF --> ICK["IconByKey"]
  MF --> LC["ListingCard"]

  Main --> LD["ListingDetailClient"]
  Main --> Sell["/sell Wizard"]
  Sell --> SS["SearchableSelect"]
  Sell --> CS
  Sell --> RCB["ReconsentBanner"]
  Main --> Dash["/dashboard"]
  Dash --> RCB
  Main --> Adm["/admin"]
  Adm --> ACT["AdminCatalogTab"]
  Adm --> AVT["AdminVerticalsTab"]
```

- **`AppProvider.tsx`:** Global auth/toast/multi-chat context (`openThreadIds`, `inboxOpen`, `chatFocusReq`), Login/Register/Forgot-Password modal, optional demo login buttons (`NEXT_PUBLIC_ENABLE_DEMO_AUTH==="true"`), auto IP city detection on login (respects `nivaar_city_manual`). Clears chat state on `logout()`.
- **`Navbar.tsx`:** Sticky header, logo, desktop nav (`Explore`, `Trust & Verify`, admin badge), user avatar/login, saved, chat icon (toggles Inbox floater), `Sell`, accessible mobile drawer (`aria-expanded`).
- **`MarketplaceFeed.tsx`:** Hero, search, `CitySelect`, GPS/IP detect, vertical tabs (>1 visible), category pills, electronics-only Quick Chips & Storage/RAM/Battery/Warranty filters, `Invoice Declared` on Electronics & Furniture, inline non-negative integer price validation (`blank`=unset, `0`=valid, `min<=max`), URL (`history.replaceState`) & `localStorage` (`nivaar_city`, `nivaar_city_manual`) sync, distinct loading / empty-inventory / zero-results / fetch-error states (never shows error + empty together).
- **`ListingCard.tsx`:** 1:1 photo, freshness ring (`<60m` flash, `<24h` today from `createdAt`), sample-photo badge (demo), tx badge, condition (hidden on `properties`), vertical `keySpec`, `Email Verified` & `Invoice Declared` pills, save toggle.
- **`ListingDetailClient.tsx`:** Breadcrumb, moderation/preview banners, gallery + lightbox (Esc/arrows), grouped specs, sticky fair-price/CTA sidebar, mobile sticky bar, Offer/Report/Invoice modals.
- **`ChatDrawer.tsx`:** Multi-box non-blocking floating dock on `≥640px` (`w-[348px]`, up to **3** windows at `≥1360px`, **2** at `768–1359px`, **1** at `640–767px`), minimized/overflow dark-green `@username` pills, compact `300px` Inbox launcher (clicking a chat spawns its own separate floater box), mobile `<640px` single full-screen sheet with back-to-inbox button, 4s polling, `Camera` thumbnail fallback on `onError`, compact safety banner, dark green outgoing bubbles.
- **`CitySelect.tsx`:** State/UT drill-down + search across 7,732 city records (36 States/UTs), 12 popular cities, optional `All India`, `Other` manual option, IP → GPS detect button.
- **`SearchableSelect.tsx`:** Searchable accessible dropdown with badges, sublabels, and pinned `otherOption`.
- **`ReconsentBanner.tsx`:** Exports `needsPolicyReconsent(user)` + explicit 4-checkbox consent card (`POST /api/auth/consent`).
- **`AdminCatalogTab.tsx` / `AdminVerticalsTab.tsx`:** Catalog submission review + JSON bulk importer; vertical/category kill-switches, limits, inline create forms, and `ConfigAuditLog` viewer.
- **`DemoFeedbackButton.tsx` / `IconByKey.tsx`:** `mailto:support@nivaarmarketplace.in` in prod vs modal DB form in dev/demo; 33-icon Lucide lookup map.

---

## 3. Design Tokens (`src/app/globals.css`)

| Token | Value | Usage |
|---|---|---|
| `--brand` | `#124b43` (and `#124E46` on dashboard/chat surfaces) | Primary actions, active pills, avatar, outgoing bubbles |
| `--brand-dark` | `#0d3832` | Hover state |
| `--brand-soft` | `#e9f1ee` | Soft pills, badges, icon containers |
| `--accent` / `--accent-dark` | `#b9ea66` / `#a6db50` | Lime highlight (fresh ring, demo badge, unread dot) |
| `--bg` | `#f7f8f4` | Page canvas |
| `--surface` / `--surface-muted` | `#ffffff` / `#eff2eb` | Cards, subtle surfaces |
| `--ink` / `--ink-muted` / `--ink-soft` | `#172522` / `#4b5c57` / `#667570` | Text hierarchy |
| `--hairline` | `#e3e7df` | Borders & dividers |

Utility classes: `.brand-btn`, `.accent-btn`, `.brand-outline`, `.brand-pill`, `.card-surface`, `.input-field`, `.c-card`, `.c-photo-box`, `.scrollbar-none`, `.tabular-nums`, `.fresh-ring`, `.skeleton`.

---

## 4. Accessibility, Responsiveness & Known Frontend Gaps

- **Implemented:** Skip link (`Skip to main content` → `#main-content`), `:focus-visible` outline (`2px solid var(--brand)`), `aria-label`s/`aria-expanded`/`role="dialog"`/`role="menu"`/`role="progressbar"`/`role="tablist"`, `env(safe-area-inset-bottom)` in chat composer, `overflow-x: clip` on `html/body`, `min-w-0` + `break-words` inside cards & chat bubbles.
- **Known mismatches:**
  - `ListingCard.tsx` and `ListingDetailClient.tsx` still check hardcoded `verticalId === ...` strings rather than strictly reading `cardLayout` / `showOnCard`.
  - `sell/page.tsx` enforces min price `₹500` while `validators.ts` allows `₹100`.
  - `messages/page.tsx` shows offer Accept/Decline buttons to `isSeller` only, whereas `ChatDrawer.tsx` & `PATCH /api/offers/[messageId]` allow any non-sender recipient.
  - `ListingDetailClient.tsx` shows `rating`/`reviewsCount` when `>0`, though no review submission UI exists.
  - Slight hex drift between `#124B43` (`--brand`) and `#124E46` (dashboard/chat).
