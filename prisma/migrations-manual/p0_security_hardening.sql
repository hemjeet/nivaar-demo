-- =============================================================================
-- Nivaar Marketplace — Phase 1 (P0) Security Hardening Migration (PostgreSQL)
-- Backward-compatible, additive DDL + least-privilege grant lockdown.
--
-- Target order:
--   1. Run on nivaar-dev (cwvckczqqnnyqzhgyimy) FIRST and validate.
--   2. Run backup_queries.sql on nivaar-prod BEFORE applying to prod.
--   3. Obtain explicit approval before applying to nivaar-prod.
-- =============================================================================

BEGIN;

-- 1. Additive column for password-reset JWT session revocation (preserves all accounts)
ALTER TABLE public."User"
  ADD COLUMN IF NOT EXISTS "tokenVersion" INTEGER NOT NULL DEFAULT 0;

-- 2. Non-negative / enum safety CHECK constraints (safe, backward-compatible)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'User_tokenVersion_nonneg_chk'
  ) THEN
    ALTER TABLE public."User"
      ADD CONSTRAINT "User_tokenVersion_nonneg_chk" CHECK ("tokenVersion" >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Listing_priceInr_nonneg_chk'
  ) THEN
    ALTER TABLE public."Listing"
      ADD CONSTRAINT "Listing_priceInr_nonneg_chk" CHECK ("priceInr" >= 0);
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'Listing_transactionType_chk'
  ) THEN
    ALTER TABLE public."Listing"
      ADD CONSTRAINT "Listing_transactionType_chk"
      CHECK ("transactionType" IN ('SALE', 'RENT', 'LEASE', 'PG'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'MarketplaceVertical_rolloutStage_chk'
  ) THEN
    ALTER TABLE public."MarketplaceVertical"
      ADD CONSTRAINT "MarketplaceVertical_rolloutStage_chk"
      CHECK ("rolloutStage" IN ('off', 'admin_only', 'beta', 'public'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CatalogCategory_rolloutStage_chk'
  ) THEN
    ALTER TABLE public."CatalogCategory"
      ADD CONSTRAINT "CatalogCategory_rolloutStage_chk"
      CHECK ("rolloutStage" IN ('off', 'admin_only', 'beta', 'public'));
  END IF;
END $$;

-- 3. Ensure RLS is enabled on every public table & revoke direct Data API grants
--    (App accesses Postgres exclusively server-side via Prisma; anon/authenticated have no legitimate direct access)
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOR tbl IN
    SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('REVOKE ALL ON TABLE public.%I FROM anon, authenticated, PUBLIC', tbl);
  END LOOP;
END $$;

-- 4. Stop auto-granting privileges to anon/authenticated on future objects created by postgres
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON FUNCTIONS FROM anon, authenticated, PUBLIC;

COMMIT;
