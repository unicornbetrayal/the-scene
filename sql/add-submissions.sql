-- The Scene: let your team post events (and upload posters) from the website.
-- Run this AFTER setup.sql: Supabase -> SQL Editor -> New query -> paste -> Run.

-- 1. Who is allowed to post. Only emails in this list can add events,
--    even if someone else manages to make an account.
CREATE TABLE IF NOT EXISTS public.editors (
  email TEXT PRIMARY KEY
);
ALTER TABLE public.editors ENABLE ROW LEVEL SECURITY;   -- no policies = not readable from the website

-- The shared team login the website uses.
INSERT INTO public.editors (email) VALUES
  ('editor@thescene.cc')
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION public.is_editor()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.editors
    WHERE email = LOWER(COALESCE(auth.jwt() ->> 'email', ''))
  );
$$;

REVOKE EXECUTE ON FUNCTION public.is_editor() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_editor() TO authenticated;

-- 2. Editors can add, change and delete events and venues.
GRANT INSERT, UPDATE, DELETE ON public.events, public.venues TO authenticated;

DROP POLICY IF EXISTS "Editors can add events" ON public.events;
CREATE POLICY "Editors can add events" ON public.events
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can edit events" ON public.events;
CREATE POLICY "Editors can edit events" ON public.events
  FOR UPDATE TO authenticated USING ((SELECT public.is_editor())) WITH CHECK ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can delete events" ON public.events;
CREATE POLICY "Editors can delete events" ON public.events
  FOR DELETE TO authenticated USING ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can add venues" ON public.venues;
CREATE POLICY "Editors can add venues" ON public.venues
  FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can delete venues" ON public.venues;
CREATE POLICY "Editors can delete venues" ON public.venues
  FOR DELETE TO authenticated USING ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can edit venues" ON public.venues;
CREATE POLICY "Editors can edit venues" ON public.venues
  FOR UPDATE TO authenticated USING ((SELECT public.is_editor())) WITH CHECK ((SELECT public.is_editor()));

-- 3. A public "posters" folder for flyer images (images only, 10 MB max).
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('posters', 'posters', TRUE, 10485760, ARRAY['image/jpeg','image/png','image/webp','image/gif'])
ON CONFLICT (id) DO UPDATE
  SET public = TRUE,
      file_size_limit = EXCLUDED.file_size_limit,
      allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Editors can upload posters" ON storage.objects;
CREATE POLICY "Editors can upload posters" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'posters' AND (SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can replace posters" ON storage.objects;
CREATE POLICY "Editors can replace posters" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'posters' AND (SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can delete posters" ON storage.objects;
CREATE POLICY "Editors can delete posters" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'posters' AND (SELECT public.is_editor()));