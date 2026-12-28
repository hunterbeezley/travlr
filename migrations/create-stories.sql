-- Stories: an ordered set of places told by one person (issue #176)
--
-- Places from Google are stored by ID only. Google allows place IDs to be
-- kept, but not names, hours or ratings, and coordinates only briefly, so
-- the app looks up the location when it renders. Names and notes here are
-- the author's own words.

BEGIN;

CREATE TABLE IF NOT EXISTS public.stories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  slug text NOT NULL CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' AND char_length(slug) <= 80),
  title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  intro text NOT NULL DEFAULT '' CHECK (char_length(intro) <= 500),
  city text NOT NULL CHECK (char_length(city) BETWEEN 1 AND 80),
  cover_image_path text,
  cover_image_alt text NOT NULL DEFAULT '' CHECK (char_length(cover_image_alt) <= 200),
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published')),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, slug),
  CHECK (status = 'draft' OR published_at IS NOT NULL),
  -- Images live in the author's own storage folder
  CHECK (cover_image_path IS NULL OR
    (starts_with(cover_image_path, user_id::text || '/') AND strpos(cover_image_path, '..') = 0))
);

CREATE TABLE IF NOT EXISTS public.story_chapters (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  sort_order integer NOT NULL CHECK (sort_order >= 0),
  place_name text NOT NULL CHECK (char_length(place_name) BETWEEN 1 AND 120),
  neighborhood text NOT NULL DEFAULT '' CHECK (char_length(neighborhood) <= 80),
  body text NOT NULL DEFAULT '' CHECK (char_length(body) <= 2000),
  what_to_get text NOT NULL DEFAULT '' CHECK (char_length(what_to_get) <= 120),
  best_time text NOT NULL DEFAULT '' CHECK (char_length(best_time) <= 120),
  google_place_id text CHECK (google_place_id ~ '^[A-Za-z0-9_-]+$' AND char_length(google_place_id) <= 300),
  -- Only for spots the author pins by hand because Google has no entry
  latitude double precision CHECK (latitude BETWEEN -90 AND 90),
  longitude double precision CHECK (longitude BETWEEN -180 AND 180),
  -- Deferred so chapters can be reordered in one transaction
  UNIQUE (story_id, sort_order) DEFERRABLE INITIALLY DEFERRED,
  CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CHECK (google_place_id IS NULL OR latitude IS NULL)
);

CREATE TABLE IF NOT EXISTS public.story_media (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chapter_id uuid NOT NULL REFERENCES public.story_chapters(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0 CHECK (sort_order >= 0),
  kind text NOT NULL DEFAULT 'image' CHECK (kind IN ('image', 'video')),
  path text NOT NULL CHECK (strpos(path, '..') = 0),
  alt text NOT NULL DEFAULT '' CHECK (char_length(alt) <= 200)
);

CREATE INDEX IF NOT EXISTS stories_city_published_idx
  ON public.stories (city, published_at DESC) WHERE status = 'published';
CREATE INDEX IF NOT EXISTS story_chapters_place_idx
  ON public.story_chapters (google_place_id) WHERE google_place_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS story_media_chapter_idx
  ON public.story_media (chapter_id, sort_order);

CREATE OR REPLACE FUNCTION public.touch_story_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS stories_touch_updated_at ON public.stories;
CREATE TRIGGER stories_touch_updated_at
  BEFORE UPDATE ON public.stories
  FOR EACH ROW EXECUTE FUNCTION public.touch_story_updated_at();

ALTER TABLE public.stories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_chapters ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.story_media ENABLE ROW LEVEL SECURITY;

-- Published stories are readable by anyone. Drafts are private to the author.
DROP POLICY IF EXISTS "Read published or own stories" ON public.stories;
CREATE POLICY "Read published or own stories" ON public.stories
  FOR SELECT TO anon, authenticated
  USING (status = 'published' OR user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "Authors manage own stories" ON public.stories;
CREATE POLICY "Authors manage own stories" ON public.stories
  FOR ALL TO authenticated
  USING (user_id = (SELECT auth.uid()))
  WITH CHECK (user_id = (SELECT auth.uid()));

-- Chapters and media follow the story they belong to. The subqueries are
-- themselves filtered by the policies above.
DROP POLICY IF EXISTS "Read chapters of readable stories" ON public.story_chapters;
CREATE POLICY "Read chapters of readable stories" ON public.story_chapters
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id));

DROP POLICY IF EXISTS "Authors manage own chapters" ON public.story_chapters;
CREATE POLICY "Authors manage own chapters" ON public.story_chapters
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s
    WHERE s.id = story_id AND s.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.stories s
    WHERE s.id = story_id AND s.user_id = (SELECT auth.uid())));

DROP POLICY IF EXISTS "Read media of readable chapters" ON public.story_media;
CREATE POLICY "Read media of readable chapters" ON public.story_media
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.story_chapters c WHERE c.id = chapter_id));

DROP POLICY IF EXISTS "Authors manage own media" ON public.story_media;
CREATE POLICY "Authors manage own media" ON public.story_media
  FOR ALL TO authenticated
  USING (EXISTS (SELECT 1 FROM public.story_chapters c
    JOIN public.stories s ON s.id = c.story_id
    WHERE c.id = chapter_id AND s.user_id = (SELECT auth.uid())))
  WITH CHECK (starts_with(path, (SELECT auth.uid())::text || '/')
    AND EXISTS (SELECT 1 FROM public.story_chapters c
      JOIN public.stories s ON s.id = c.story_id
      WHERE c.id = chapter_id AND s.user_id = (SELECT auth.uid())));

GRANT SELECT ON public.stories, public.story_chapters, public.story_media TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE
  ON public.stories, public.story_chapters, public.story_media TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
