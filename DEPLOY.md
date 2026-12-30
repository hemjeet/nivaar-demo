# Nivaar NCR — Production Deployment Guide

This guide deploys **Nivaar NCR** on a lean, Delhi NCR-ready stack (~₹0 fixed cost during early beta).

## 1. Database — Supabase (PostgreSQL, Mumbai `ap-south-1`)
1. Create a Supabase project in **Mumbai (`ap-south-1`)**.
2. Copy the **Transaction Pooler** connection string (`port 6543`, append `?pgbouncer=true`) as `DATABASE_URL`.
3. Copy the **Direct** connection string (`port 5432`) as `DIRECT_URL`.
4. Swap to the PostgreSQL Prisma schema:
   ```bash
   cp prisma/schema.postgresql.prisma prisma/schema.prisma
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```
5. *(Recommended later)* Enable **Supabase Realtime** on the `Message` table to replace 4s polling in `ChatDrawer.tsx`.

## 2. Images & Private Invoices — Cloudflare R2 or AWS S3
- Create **two buckets** in Mumbai (`ap-south-1` for S3):
  - `nivaar-ncr-photos` — **public read** via CloudFront (or R2 custom domain) for listing photos.
  - `nivaar-ncr-invoices` — **strictly private** for redacted GST bills.
- Configure CORS on the photos bucket to allow `PUT` from your Vercel domain (for `/api/upload/presign`).
- Set env vars: `S3_REGION`, `S3_BUCKET`, `S3_PRIVATE_BUCKET`, `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY`, `S3_PUBLIC_BASE_URL` (and `S3_ENDPOINT` only for Cloudflare R2).
- When these env vars are omitted locally, uploads fall back automatically to `public/uploads/`.

## 3. Rate Limiting — Upstash Redis
1. Create a free Redis database in **Mumbai (`ap-south-1`)** on Upstash.
2. Add `UPSTASH_REDIS_REST_URL` and `UPSTASH_REDIS_REST_TOKEN`.
3. Protects `/api/auth/register`, `/api/auth/login`, `/api/auth/aadhaar`, `/api/upload`, and `POST /api/listings` across serverless instances.

## 4. Host on Vercel
1. Push this repo to GitHub and import into **Vercel**.
2. Add all variables from `.env.example` (generate fresh random values for `AUTH_SECRET` and `AADHAAR_HASH_SECRET`).
3. Set `FORCE_SECURE_COOKIES="true"`.
4. Deploy — Vercel runs `prisma generate && next build` automatically.

## 5. Going Public (Replacing Demo OTP & Aadhaar Mock)
- **SMS OTP:** Replace the `otp !== "123456"` check in `src/app/api/auth/register/route.ts` and `src/app/api/auth/otp/route.ts` with **MSG91 / 2Factor / Firebase Phone Auth** (DLT registered).
- **Aadhaar Verification:** Replace the mock check in `src/app/api/auth/aadhaar/route.ts` with **Setu DigiLocker** or **Cashfree OKYC** — keep saving **only** `aadhaarLast4` and the unique salted `aadhaarHash`.
- **Bot Protection:** Add **Cloudflare Turnstile** widget to the Register/OTP modal and `/sell`.
