# Developer Onboarding Guide

---

## 1. Prerequisites

- **Node.js** 20+ (LTS; repo tested on Node 24) and **npm**
- **Git** with access to the repository
- A **development Supabase PostgreSQL** project (never develop against `nivaar-prod`!)
- Optional for local dev: Resend API key (leave blank for simulated OTP), Upstash Redis (falls back to in-memory `Map`), AWS S3 / R2 bucket (falls back to `public/uploads/` in non-prod)

---

## 2. Step-by-Step Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Create `.env` from template:**
   ```bash
   cp .env.example .env
   ```
   Fill in your **dev** `DATABASE_URL` (port `6543`, `?pgbouncer=true`) and `DIRECT_URL` (port `5432`), plus three distinct 32+ character random secrets for `AUTH_SECRET`, `EMAIL_OTP_SECRET`, and `AADHAAR_HASH_SECRET`:
   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
   For simulated OTP and demo login locally, set:
   ```env
   NEXT_PUBLIC_DEMO_MODE="true"
   ENABLE_DEMO_AUTH="true"
   NEXT_PUBLIC_ENABLE_DEMO_AUTH="true"
   ```
3. **Generate Prisma client & verify DB schema:**
   ```bash
   npx prisma generate
   ```
   *(If initializing a brand-new **empty dev** database only: run `npx prisma db push`, then apply [`prisma/migrations-manual/p0_security_hardening.sql`](../prisma/migrations-manual/p0_security_hardening.sql) and [`prisma/migrations-manual/p1_multi_vertical_ux.sql`](../prisma/migrations-manual/p1_multi_vertical_ux.sql), then run the idempotent seeds `seed-multi-category.ts`, `seed-catalog.ts`, `seed-vehicles-catalog.ts`, and `seed-vehicles-2026-update.ts` via `npx tsx`. **Do NOT run `npm run db:seed` on shared/staging/prod DBs.**)*
4. **Start dev server:**
   ```bash
   npm run dev
   ```
   Visit [http://localhost:3000](http://localhost:3000) and verify `GET /api/health` returns `200 {"ok":true,"db":"ok",...}`.

---

## 3. Coding Conventions

- **TypeScript strict mode** (`noEmit` clean before pushing). Avoid `any`; use DTO interfaces from `src/lib/types.ts`.
- **Route handlers:** Always use `getCurrentUser()` (verifies `tokenVersion`) on state-changing or privileged routes; validate bodies with `zod` (safeParse with `.catch(() => ({}))` on `req.json()`); call `checkRateLimit()` on public/mutation endpoints; return explicit `400`/`401`/`403`/`404`/`409`/`429` JSON `{ error: string }`.
- **Privacy & serialization:** Never return raw Prisma `User` or `Listing` objects to public clients — always use `publicUserSelect`, `serializeListing()`, and `stripSensitiveSpecs()`.
- **Config over hardcoding:** Read verticals, categories, limits, tx types, and spec fields from `marketplaceConfig.ts` / `/api/config/marketplace`.
- **Styling:** Use Tailwind CSS v4 utilities and existing tokens (`#124B43` / `#124E46`, `#B9EA66`, `#F7F8F4`, `#172522`, `#E3E7DF`, `Manrope` + `Inter`, `.brand-btn`, `.card-surface`, `.input-field`). Never add dark/black buttons or outgoing bubbles where brand green belongs.
- **Keep changes minimal:** Do not introduce unnecessary packages, microservices, or refactors outside the task scope.

---

## 4. Contribution & Release Workflow

1. Create a focused feature branch (`fix/...`, `feat/...`, `chore/...`).
2. Implement the minimal change (additive, backward-compatible SQL in `prisma/migrations-manual/` if schema changes, paired with a rollback script).
3. Update relevant `/docs` / `README.md` / `AGENTS.md` / `.env.example` **only if** functionality, schema, env vars, security, APIs, or architecture changed (see [`AGENTS.md`](../AGENTS.md#6-documentation-maintenance-policy-mandatory)).
4. Run `npx tsc --noEmit` and `npm run build`.
5. Push to **demo** (`git push personal <branch>:main`) and validate on https://nivaar-demo.vercel.app/.
6. Apply prod DB backup + migrations **only after explicit approval**, then fast-forward merge `main` and push `origin/main`.

---

## 5. Recommended First Reading

1. [`AGENTS.md`](../AGENTS.md) — Rules & gotchas
2. [`architecture.md`](./architecture.md) — System diagrams & flows
3. [`database-design.md`](./database-design.md) — Schema & RLS boundaries
4. [`business-logic.md`](./business-logic.md) — Verticals, limits, moderation & consent
5. [`api-reference.md`](./api-reference.md) — Endpoints & contracts
