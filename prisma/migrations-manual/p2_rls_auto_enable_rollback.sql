-- =============================================================================
-- Nivaar Marketplace — Rollback for rls_auto_enable Event Trigger
-- =============================================================================

BEGIN;

DROP EVENT TRIGGER IF EXISTS ensure_rls;
DROP FUNCTION IF EXISTS public.rls_auto_enable();

COMMIT;
