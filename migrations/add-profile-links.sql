-- Links from a writer's page to their other accounts (issue #207)
--
-- Run this BEFORE deploying the matching app code, which reads the new
-- columns. Instagram, TikTok and YouTube are kept as handles, not addresses:
-- the app builds the address, so a link can only go to the right site.

BEGIN;

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS instagram text,
  ADD COLUMN IF NOT EXISTS tiktok text,
  ADD COLUMN IF NOT EXISTS youtube text;

ALTER TABLE public.users
  DROP CONSTRAINT IF EXISTS users_instagram_handle,
  DROP CONSTRAINT IF EXISTS users_tiktok_handle,
  DROP CONSTRAINT IF EXISTS users_youtube_handle;
ALTER TABLE public.users
  ADD CONSTRAINT users_instagram_handle
    CHECK (instagram ~ '^[A-Za-z0-9._]{1,30}$' AND instagram ~ '[A-Za-z0-9_]'),
  ADD CONSTRAINT users_tiktok_handle
    CHECK (tiktok ~ '^[A-Za-z0-9._]{2,24}$' AND tiktok ~ '[A-Za-z0-9_]'),
  ADD CONSTRAINT users_youtube_handle
    CHECK (youtube ~ '^[A-Za-z0-9._-]{3,30}$' AND youtube ~ '[A-Za-z0-9_]');

-- A trigger and not a constraint, because older profiles may hold websites
-- that wouldn't pass. Those stay as they are, and the app doesn't show them.
CREATE OR REPLACE FUNCTION public.check_user_website()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.website IS NOT DISTINCT FROM OLD.website THEN
    RETURN NEW;
  END IF;
  IF NEW.website IS NOT NULL AND (
    char_length(NEW.website) > 200
    OR NEW.website !~* '^https://[a-z0-9-]+(\.[a-z0-9-]+)+(:[0-9]+)?([/?#][^[:space:]]*)?$'
  ) THEN
    RAISE EXCEPTION 'Website must be an https address' USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS users_check_website ON public.users;
CREATE TRIGGER users_check_website
  BEFORE INSERT OR UPDATE OF website ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.check_user_website();

-- New columns are private until listed here: see restrict-user-profile-columns.sql.
-- Row-level security still limits changes to your own profile.
GRANT SELECT (instagram, tiktok, youtube) ON public.users TO anon, authenticated;
GRANT UPDATE (instagram, tiktok, youtube, website) ON public.users TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
