-- Limit which user profile columns the API roles can read (issue #171)
--
-- Deploy the matching app code BEFORE running this. Older builds request
-- columns this migration removes, so their profile queries would fail.
--
-- Row-level security decides which rows are visible, not which columns, so
-- column privileges are used here. New columns on users are private until
-- they are added to a GRANT below.

BEGIN;

-- 1. Build the search index from public profile fields only
CREATE OR REPLACE FUNCTION public.update_user_search_vector()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_catalog
AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.username, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.full_name, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.bio, '')), 'C');
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_search_vector_update ON public.users;
CREATE TRIGGER users_search_vector_update
  BEFORE INSERT OR UPDATE OF username, full_name, bio
  ON public.users
  FOR EACH ROW
  EXECUTE FUNCTION public.update_user_search_vector();

UPDATE public.users SET username = username;

-- 2. Search public profile fields only. The return type changes, so the old
-- function has to be dropped. SECURITY DEFINER lets it use search_vector,
-- which callers can no longer read themselves.
DROP FUNCTION IF EXISTS public.search_users(text, integer);
CREATE FUNCTION public.search_users(
  search_query text,
  result_limit integer DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  username text,
  full_name text,
  bio text,
  profile_image text,
  location text,
  follower_count bigint,
  collection_count bigint,
  rank real
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_catalog
AS $$
  WITH q AS (
    SELECT lower(trim(search_query)) AS term,
           plainto_tsquery('english', search_query) AS ts
  ),
  matches AS (
    SELECT
      u.id,
      u.username::text AS username,
      u.full_name::text AS full_name,
      u.bio::text AS bio,
      u.profile_image::text AS profile_image,
      u.location::text AS location,
      u.created_at,
      (SELECT count(*) FROM user_follows f WHERE f.following_id = u.id) AS follower_count,
      (SELECT count(*) FROM collections c WHERE c.user_id = u.id AND c.is_public) AS collection_count,
      (CASE
        WHEN lower(u.username) = q.term THEN 1.0
        WHEN starts_with(lower(u.username), q.term) THEN 0.8
        WHEN strpos(lower(u.username), q.term) > 0 THEN 0.6
        WHEN starts_with(lower(u.full_name), q.term) THEN 0.5
        WHEN strpos(lower(u.full_name), q.term) > 0 THEN 0.4
        WHEN u.search_vector @@ q.ts THEN 0.3 * ts_rank(u.search_vector, q.ts)
        ELSE 0
      END)::real AS rank
    FROM users u CROSS JOIN q
    WHERE q.term <> ''
      AND (
        strpos(lower(u.username), q.term) > 0
        OR strpos(lower(u.full_name), q.term) > 0
        OR u.search_vector @@ q.ts
      )
  )
  SELECT m.id, m.username, m.full_name, m.bio, m.profile_image, m.location,
         m.follower_count, m.collection_count, m.rank
  FROM matches m
  ORDER BY m.rank DESC, m.follower_count DESC, m.created_at DESC
  LIMIT least(greatest(result_limit, 0), 50);
$$;

GRANT EXECUTE ON FUNCTION public.search_users(text, integer) TO anon, authenticated;

-- 3. Replace table-wide read access with a list of public columns
REVOKE SELECT ON public.users FROM PUBLIC, anon, authenticated;

GRANT SELECT (
  id, username, full_name, bio, location, website, profile_image,
  created_at, updated_at
) ON public.users TO anon, authenticated;

-- The app reads the signed-in user's own settings from this column
GRANT SELECT (preferences) ON public.users TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';

-- Verify: both columns should be false on every row
SELECT r.role_name,
       has_column_privilege(r.role_name, 'public.users', 'email', 'SELECT') AS can_read_email,
       has_column_privilege(r.role_name, 'public.users', 'date_of_birth', 'SELECT') AS can_read_date_of_birth
FROM (VALUES ('anon'), ('authenticated')) AS r(role_name);
