-- =============================================================================
-- Nivaar Marketplace — Phase 1 (P0) Rollback Script
-- Safely reverts additive schema changes WITHOUT restoring insecure anon/authenticated grants.
-- =============================================================================

BEGIN;

ALTER TABLE public."User" DROP CONSTRAINT IF EXISTS "User_tokenVersion_nonneg_chk";
ALTER TABLE public."Listing" DROP CONSTRAINT IF EXISTS "Listing_priceInr_nonneg_chk";
ALTER TABLE public."Listing" DROP CONSTRAINT IF EXISTS "Listing_transactionType_chk";
ALTER TABLE public."MarketplaceVertical" DROP CONSTRAINT IF EXISTS "MarketplaceVertical_rolloutStage_chk";
ALTER TABLE public."CatalogCategory" DROP CONSTRAINT IF EXISTS "CatalogCategory_rolloutStage_chk";

-- Only drop tokenVersion if rolling back app code to commit 0ac6b6f (not required if staying forward-compatible)
ALTER TABLE public."User" DROP COLUMN IF EXISTS "tokenVersion";

COMMIT;
