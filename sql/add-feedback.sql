-- The Scene: let visitors send feedback, and let editors read it on the Admin page.
-- Run this AFTER add-submissions.sql: Supabase -> SQL Editor -> New query -> paste -> Run.

CREATE TABLE IF NOT EXISTS public.feedback (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  message TEXT NOT NULL CHECK (char_length(message) BETWEEN 1 AND 2000),
  contact TEXT CHECK (char_length(contact) <= 200),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE public.feedback ENABLE ROW LEVEL SECURITY;

-- Anyone can send feedback, but only editors can read or delete it.
GRANT INSERT ON public.feedback TO anon, authenticated;
GRANT SELECT, DELETE ON public.feedback TO authenticated;

DROP POLICY IF EXISTS "Anyone can send feedback" ON public.feedback;
CREATE POLICY "Anyone can send feedback" ON public.feedback
  FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Editors can read feedback" ON public.feedback;
CREATE POLICY "Editors can read feedback" ON public.feedback
  FOR SELECT TO authenticated USING ((SELECT public.is_editor()));

DROP POLICY IF EXISTS "Editors can delete feedback" ON public.feedback;
CREATE POLICY "Editors can delete feedback" ON public.feedback
  FOR DELETE TO authenticated USING ((SELECT public.is_editor()));
