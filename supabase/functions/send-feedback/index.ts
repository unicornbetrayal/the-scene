// send-feedback: saves a message from the website's feedback form, but only after
// Cloudflare confirms the security check (Turnstile) was passed.
// Deploy it in Supabase as an Edge Function named "send-feedback" with "Verify JWT" turned off,
// and add the Turnstile secret key as the secret TURNSTILE_SECRET_KEY.

import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS'
};

function reply(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

function text(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

async function passedCheck(token: string, ip: string | null): Promise<boolean> {
  const form = new URLSearchParams({ secret: Deno.env.get('TURNSTILE_SECRET_KEY') ?? '', response: token });
  if (ip) form.set('remoteip', ip);

  const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const result = await response.json();
  if (!result.success) console.error('Turnstile check failed:', result['error-codes']);
  return result.success === true;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply(405, { error: 'Use POST.' });

  let input: Record<string, unknown>;
  try {
    input = await req.json();
  } catch {
    return reply(400, { error: 'That request didn’t make sense.' });
  }

  const message = text(input.message);
  const contact = text(input.contact);
  const token = text(input.captchaToken);

  if (!message) return reply(400, { error: 'Write a message first.' });
  if (message.length > 2000) return reply(400, { error: 'Keep the message under 2,000 characters.' });
  if (contact.length > 200) return reply(400, { error: 'Keep the contact info under 200 characters.' });
  if (!token) return reply(400, { error: 'Finish the security check first, then send.' });

  if (!await passedCheck(token, req.headers.get('cf-connecting-ip'))) {
    return reply(403, { error: 'The security check didn’t go through. Try it again.' });
  }

  // The service role key is provided to Edge Functions by Supabase and never leaves the server.
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { error } = await db.from('feedback').insert({ message, contact: contact || null });
  if (error) {
    console.error('Insert failed:', error);
    return reply(500, { error: 'It couldn’t be saved. Try again later.' });
  }

  return reply(200, { ok: true });
});
