-- The Scene: let editors add pictures to venues from the Admin page.
-- Run this AFTER add-submissions.sql: Supabase -> SQL Editor -> New query -> paste -> Run.
-- The images go in the existing "posters" storage bucket, under venues/.

ALTER TABLE public.venues
  ADD COLUMN IF NOT EXISTS photo_urls TEXT[] NOT NULL DEFAULT '{}';

-- Makes the new column available to the website right away.
NOTIFY pgrst, 'reload schema';
