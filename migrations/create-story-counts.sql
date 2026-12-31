-- How often each story is viewed, saved, shared, and opened in Google Maps
-- (issue #209). Totals per day only: nothing here says who did it.

BEGIN;

CREATE TABLE IF NOT EXISTS public.story_daily_counts (
  story_id uuid NOT NULL REFERENCES public.stories(id) ON DELETE CASCADE,
  day date NOT NULL,
  views integer NOT NULL DEFAULT 0 CHECK (views >= 0),
  saves integer NOT NULL DEFAULT 0 CHECK (saves >= 0),
  map_taps integer NOT NULL DEFAULT 0 CHECK (map_taps >= 0),
  shares integer NOT NULL DEFAULT 0 CHECK (shares >= 0),
  PRIMARY KEY (story_id, day)
);

ALTER TABLE public.story_daily_counts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authors read own story counts" ON public.story_daily_counts;
CREATE POLICY "Authors read own story counts" ON public.story_daily_counts
  FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.stories s
    WHERE s.id = story_id AND s.user_id = (SELECT auth.uid())));

-- Counts only change through the function below
REVOKE ALL ON public.story_daily_counts FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.story_daily_counts TO authenticated;

-- Adds one to today's count. Readers don't need an account, so anyone can
-- call this: treat the numbers as a guide, and never pay people by them.
CREATE OR REPLACE FUNCTION public.count_story_action(p_story_id uuid, p_action text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  IF p_action IS NULL OR p_action NOT IN ('view', 'save', 'map_tap', 'share') THEN
    RAISE EXCEPTION 'Unknown action' USING ERRCODE = '22023';
  END IF;

  -- Drafts and the author's own visits don't count
  IF NOT EXISTS (
    SELECT 1 FROM public.stories s
    WHERE s.id = p_story_id AND s.status = 'published'
      AND s.user_id IS DISTINCT FROM auth.uid()
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.story_daily_counts AS c (story_id, day, views, saves, map_taps, shares)
  VALUES (
    p_story_id,
    (now() AT TIME ZONE 'utc')::date,
    (p_action = 'view')::integer,
    (p_action = 'save')::integer,
    (p_action = 'map_tap')::integer,
    (p_action = 'share')::integer
  )
  ON CONFLICT (story_id, day) DO UPDATE SET
    views = c.views + EXCLUDED.views,
    saves = c.saves + EXCLUDED.saves,
    map_taps = c.map_taps + EXCLUDED.map_taps,
    shares = c.shares + EXCLUDED.shares;
END;
$$;

REVOKE ALL ON FUNCTION public.count_story_action(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.count_story_action(uuid, text) TO anon, authenticated;

-- Totals for the signed-in author's stories. Null days means all time.
-- Runs as the caller, so the policy above decides what they see.
CREATE OR REPLACE FUNCTION public.get_my_story_counts(p_days integer DEFAULT NULL)
RETURNS TABLE (story_id uuid, views bigint, saves bigint, map_taps bigint, shares bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
  SELECT c.story_id, sum(c.views), sum(c.saves), sum(c.map_taps), sum(c.shares)
  FROM public.story_daily_counts c
  WHERE p_days IS NULL OR c.day > (now() AT TIME ZONE 'utc')::date - p_days
  GROUP BY c.story_id;
$$;

REVOKE ALL ON FUNCTION public.get_my_story_counts(integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_my_story_counts(integer) TO authenticated;

COMMIT;

NOTIFY pgrst, 'reload schema';
