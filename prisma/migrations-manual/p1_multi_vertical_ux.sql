-- =============================================================================
-- Nivaar Marketplace — Phase 2 (P1) Category Label Normalization (PostgreSQL)
-- Resolves duplicate "Commercial" shortLabel across Vehicles and Properties.
--
-- Target order:
--   1. Applied & validated on nivaar-dev (cwvckczqqnnyqzhgyimy) FIRST.
--   2. Run backup_queries.sql on nivaar-prod BEFORE applying.
--   3. Obtain explicit approval before applying to nivaar-prod.
-- =============================================================================

BEGIN;

UPDATE public."CatalogCategory"
SET "shortLabel" = 'Commercial Vehicles'
WHERE id = 'commercial-vehicles';

UPDATE public."CatalogCategory"
SET "shortLabel" = 'Commercial Spaces'
WHERE id = 'commercial-spaces';

-- Enforce case-insensitive uniqueness on active shortLabel values (safe after resolving "Commercial" above)
CREATE UNIQUE INDEX IF NOT EXISTS "CatalogCategory_shortLabel_lower_key"
  ON public."CatalogCategory" (lower("shortLabel"))
  WHERE "isActive" = true;

COMMIT;
