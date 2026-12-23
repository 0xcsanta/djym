// Envoie le code de connexion de djym.app/admin, seulement à l'adresse du compte admin.
// La réponse est la même pour toutes les adresses : on ne peut pas deviner laquelle est la bonne.
// Le contrôle qui protège les chiffres est dans la base (private.is_admin), pas ici.
import { createClient } from 'npm:@supabase/supabase-js@2';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function sendCode(email: string) {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: allowed, error } = await admin.rpc('admin_email_matches', { p_email: email });
  if (error) return console.error('admin-code check failed', error.message);
  if (!allowed) return;
  // Supabase limite lui-même les envois (un par minute et par adresse)
  const { error: sendError } = await admin.auth.signInWithOtp({ email, options: { shouldCreateUser: false } });
  if (sendError) console.error('admin-code send failed', sendError.message);
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);
  const body = await req.json().catch(() => null);
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!email || email.length > 254) return json({ error: 'bad_request' }, 400);
  // en arrière-plan : le temps de réponse ne trahit pas la bonne adresse
  EdgeRuntime.waitUntil(sendCode(email).catch((e) => console.error('admin-code', e?.message)));
  return json({ ok: true });
});
