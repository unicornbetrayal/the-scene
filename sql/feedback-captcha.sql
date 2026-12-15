-- The Scene: feedback can only be sent through the send-feedback Edge Function,
-- which checks the CAPTCHA first. Stops scripts from writing straight to the table.
-- Run this AFTER the function is deployed and the site update is live:
-- Supabase -> SQL Editor -> New query -> paste -> Run.

DROP POLICY IF EXISTS "Anyone can send feedback" ON public.feedback;
REVOKE INSERT ON public.feedback FROM anon, authenticated;

-- The function saves messages with the service role, which skips Row Level Security.
GRANT INSERT ON public.feedback TO service_role;
