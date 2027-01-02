-- =============================================================================
-- Pre-Migration Snapshot & Verification Queries (Read-Only)
-- Save output before applying P0 or P1 migrations to nivaar-prod.
-- Note: Supabase Pro provides automated PITR / daily backups; for Free tier,
-- also run `pg_dump` or export table CSVs via Dashboard before DDL changes.
-- =============================================================================

SELECT json_build_object(
  'snapshot_at', now(),
  'users', (SELECT count(*) FROM public."User"),
  'listings', (SELECT count(*) FROM public."Listing"),
  'reports', (SELECT count(*) FROM public."Report"),
  'saved_listings', (SELECT count(*) FROM public."SavedListing"),
  'chat_threads', (SELECT count(*) FROM public."ChatThread"),
  'messages', (SELECT count(*) FROM public."Message"),
  'verticals', (SELECT json_agg(v ORDER BY v."sortOrder") FROM public."MarketplaceVertical" v),
  'categories', (SELECT json_agg(json_build_object(
    'id', id, 'verticalId', "verticalId", 'label', label, 'shortLabel', "shortLabel",
    'isEnabled', "isEnabled", 'rolloutStage', "rolloutStage", 'sortOrder', "sortOrder"
  ) ORDER BY "verticalId", "sortOrder") FROM public."CatalogCategory"),
  'spec_fields', (SELECT count(*) FROM public."CategorySpecField")
) AS pre_migration_snapshot;
