-- The Scene: let editors remove venues from the Admin page.
-- Supabase -> SQL Editor -> New query -> paste -> Run.
-- Events at a removed venue stay up and show "Venue TBA".

GRANT DELETE ON public.venues TO authenticated;

DROP POLICY IF EXISTS "Editors can delete venues" ON public.venues;
CREATE POLICY "Editors can delete venues" ON public.venues
  FOR DELETE TO authenticated USING ((SELECT public.is_editor()));