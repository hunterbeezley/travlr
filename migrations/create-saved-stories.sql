-- Stories a reader has saved for later (issue #184). Private to the reader.

BEGIN;

CREATE TABLE IF NOT EXISTS public.saved_stories (
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, story_id)
);

CREATE INDEX IF NOT EXISTS saved_stories_story_idx ON public.saved_stories (story_id);

ALTER TABLE public.saved_stories ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Read own saves" ON public.saved_stories;
CREATE POLICY "Read own saves" ON public.saved_stories
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

-- The subquery is filtered by the policies on stories, so somebody else's
-- draft can't be saved
DROP POLICY IF EXISTS "Save readable stories" ON public.saved_stories;
CREATE POLICY "Save readable stories" ON public.saved_stories
  FOR INSERT TO authenticated
  WITH CHECK (user_id = (SELECT auth.uid())
    AND EXISTS (SELECT 1 FROM public.stories s WHERE s.id = story_id));

DROP POLICY IF EXISTS "Remove own saves" ON public.saved_stories;
CREATE POLICY "Remove own saves" ON public.saved_stories
  FOR DELETE TO authenticated
  USING (user_id = (SELECT auth.uid()));

REVOKE ALL ON public.saved_stories FROM anon, authenticated;
GRANT SELECT, DELETE ON public.saved_stories TO authenticated;
-- The time of saving is always set by the database
GRANT INSERT (user_id, story_id) ON public.saved_stories TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
