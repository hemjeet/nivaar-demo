-- =============================================================================
-- Nivaar Marketplace — Phase 2 (P1) Rollback Script
-- =============================================================================

BEGIN;

DROP INDEX IF EXISTS public."CatalogCategory_shortLabel_lower_key";

UPDATE public."CatalogCategory"
SET "shortLabel" = 'Commercial'
WHERE id IN ('commercial-vehicles', 'commercial-spaces');

COMMIT;
