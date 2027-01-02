# Nivaar Marketplace — Technical Documentation

Concise, code-verified documentation for engineers and AI coding agents. All statements derive directly from the repository (`src/`, `prisma/`, `infra/`, `next.config.ts`, `vercel.json`) and read-only production schema verification.

---

## Documentation Map

| Doc | Focus | Primary Audience |
|---|---|---|
| [`architecture.md`](./architecture.md) | Product overview, stack, architecture decisions, system boundaries, Mermaid architecture & sequence diagrams | Everyone (start here) |
| [`database-design.md`](./database-design.md) | All 18 Prisma models, Mermaid ER diagram, constraints, indexes, migrations, Supabase RLS & grants | Backend / Data / Security |
| [`api-reference.md`](./api-reference.md) | All 40 API routes (auth, marketplace, utility, admin), validation, rate limits, responses, error codes, quirks | Backend / Frontend |
| [`environment-config.md`](./environment-config.md) | Every env var, required/optional matrix, `nivaar-dev` / `nivaar-prod` / demo isolation | DevOps / Backend |
| [`security-privacy.md`](./security-privacy.md) | Auth, JWT + `tokenVersion`, OTP, password reset, RLS, storage, privacy redactions, CSP, known gaps | Security / Backend |
| [`business-logic.md`](./business-logic.md) | Verticals, categories, rollout flags, quotas, specs, moderation, listing lifecycle, pricing, consent | Product / Full-stack |
| [`frontend-architecture.md`](./frontend-architecture.md) | App Router routes, SEO/sitemap/canonicals, 13 components, state, design tokens, responsive & error states | Frontend |
| [`deployment-operations.md`](./deployment-operations.md) | Local dev, Vercel (`bom1`), manual migrations, Terraform S3, health/analytics, backups, rollback | DevOps / On-call |
| [`testing-troubleshooting.md`](./testing-troubleshooting.md) | Test coverage, commands, regression matrix, known bugs & troubleshooting playbook | QA / Engineering |
| [`onboarding.md`](./onboarding.md) | Prerequisites, step-by-step setup, conventions, workflow & architectural guidelines | New developers |

Also see root files: [`README.md`](../README.md), [`AGENTS.md`](../AGENTS.md), and [`.env.example`](../.env.example).

---

## Recommended Reading Paths

- **New Developer:** `README.md` → `onboarding.md` → `architecture.md` → `business-logic.md`
- **Backend / API Task:** `AGENTS.md` → `api-reference.md` → `database-design.md` → `security-privacy.md`
- **Frontend / UI Task:** `AGENTS.md` → `frontend-architecture.md` → `business-logic.md`
- **Production Release / Incident:** `deployment-operations.md` → `environment-config.md` → `testing-troubleshooting.md`

---

## Status Legend Used Across Docs

| Label | Meaning |
|---|---|
| **Implemented** | Active code present and wired end-to-end |
| **Gated / Conditional** | Implemented behind env flags or only enabled in demo/dev |
| **Planned** | Declared in metadata/UI/env examples, not yet implemented in code |
| **Legacy / Unused** | Older code/schema/docs retained in repo, superseded by newer implementation |
| **Inconsistency** | Confirmed mismatch across layers (UI vs API, schema vs code, or doc vs code) |

---

## When to Update Docs

Documentation must be updated **only when major changes or new functional/architectural changes** occur (new route, schema/migration, env var, security rule, vertical/business rule, deployment step, or resolved gap). When a change does not alter documented behavior, **leave the docs untouched**. See the mapping table in [`AGENTS.md`](../AGENTS.md#6-documentation-maintenance-policy-mandatory).
