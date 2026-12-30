# Nivaar NCR

Hyperlocal, trust-first C2C marketplace exclusively for buying and selling pre-owned electronics across **Delhi NCR** (Delhi, Gurugram, Noida, Greater Noida, Faridabad, and Ghaziabad).

Built with the approved **Carousell.sg-inspired** clean white UI/UX and Nivaar emerald trust accents.

## Features
- **Marketplace Feed (`/`):** Sticky navbar with inline electronics categories, full-width Search + NCR City selector, compact split promo banners, Explore Category icon strip, `Aadhaar & Bill-Verified Picks` 4-column featured row, `Fresh NCR Finds` grid with **seller-above-photo 1:1 card anatomy**, trust toggles (`Bill Available Only`, `Under Warranty`, `Verified Sellers`), max price slider, and sort.
- **Post a Gadget (`/sell`):** Guided 4-step form with real image uploads (`/api/upload` → `public/uploads/`), redacted invoice image upload, category-specific specs, condition checklist & repair disclosure, live **Smart NCR Fair Price Band** estimator, and city-specific Metro/Mall meetup zones.
- **Listing Detail (`/listings/[id]`):** Swipeable photo gallery, redacted invoice preview modal, structured specs table, condition & repair disclosure report card, NCR safe public meetup pin map, **Make an Offer** modal, and **Chat with Seller**.
- **In-App Chat & Offer Drawer + Full Inbox (`/messages`):** Persistent SQLite message threads with polling, pinned listing bar, quick-action chips, structured Offer accept/decline flow, and live **anti-scam warning banner + QR/advance-payment keyword detection**.
- **User Dashboard (`/dashboard`):** Manage active listings (`Mark Active`, `Reserve`, `Mark Sold`, `Bump`, `Delete`), Saved Gadgets, Active Offers/Chats, and demo `NCR Resident / ID Verified` badge toggle.

## Quick Start
```bash
npm install
npx prisma generate
npx prisma db push
npm run db:seed
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Demo Sign-In
Click **Log in** in the top navigation to choose a pre-seeded NCR account (with active listings, saved gadgets, and chats):
- `kabir.sethi` (Delhi · ID Verified)
- `rohan.malhotra` (Gurugram · ID Verified)
- `ananya.v` (Noida · ID Verified)

Or enter any 10-digit Indian mobile number with demo OTP **`123456`**.

## Tech Stack
- **Next.js 15 (App Router)** + **TypeScript** + **Tailwind CSS v4**
- **Prisma ORM** + **SQLite** (`prisma/dev.db`, ready to swap to PostgreSQL)
- **JWT HTTP-only Cookie Auth** (`jose`) + **Zod** validation
- **Local Multipart Uploads** (`public/uploads/`)
