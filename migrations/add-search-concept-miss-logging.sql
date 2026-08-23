-- Log searches that matched no concept in src/lib/searchConcepts.ts, so
-- dictionary gaps (e.g. "lunch" missing until a user hit it - see #165) show
-- up as data instead of only by someone noticing in the field.
-- Migration: add-search-concept-miss-logging.sql
-- Created: 2026-08-23

CREATE TABLE IF NOT EXISTS search_concept_misses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  query TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  places_result_count INT NOT NULL DEFAULT 0,
  collections_result_count INT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Query pattern is "review recent misses with thin literal results too" -
-- those are the highest-value gaps to backfill into the dictionary.
CREATE INDEX IF NOT EXISTS search_concept_misses_created_at_idx
  ON search_concept_misses (created_at DESC);

ALTER TABLE search_concept_misses ENABLE ROW LEVEL SECURITY;

-- Write-only from the client (including anonymous - search doesn't require
-- login), by design: no SELECT policy, so query text is only reviewable via
-- the Supabase dashboard/service role, not by other app users.
CREATE POLICY "Anyone can log a search concept miss"
  ON search_concept_misses FOR INSERT
  WITH CHECK (true);

COMMENT ON TABLE search_concept_misses IS 'Search queries that matched no entry in the concept dictionary (src/lib/searchConcepts.ts) - review periodically to find gaps worth adding.';
