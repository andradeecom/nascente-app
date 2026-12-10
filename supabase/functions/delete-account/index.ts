// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const AVATAR_BUCKET = 'avatars';
const AVATAR_LIST_LIMIT = 100;

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return json({ error: 'METHOD_NOT_ALLOWED' }, 405);
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) return json({ error: 'NOT_AUTHENTICATED' }, 401);

  const userClient = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await userClient.auth.getUser();
  if (authError || !user) return json({ error: 'NOT_AUTHENTICATED' }, 401);

  const adminClient = createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));

  try {
    const { data: objects } = await adminClient.storage
      .from(AVATAR_BUCKET)
      .list(user.id, { limit: AVATAR_LIST_LIMIT });
    if (objects?.length) {
      await adminClient.storage.from(AVATAR_BUCKET).remove(objects.map((object) => `${user.id}/${object.name}`));
    }
  } catch (error) {
    console.error('[delete-account] avatar cleanup failed', error);
  }

  const { error: deleteError } = await adminClient.auth.admin.deleteUser(user.id, false);
  if (deleteError) {
    console.error('[delete-account] auth delete failed', deleteError);
    return json({ error: 'DELETE_FAILED', message: deleteError.message }, 500);
  }

  return json({ success: true });
});

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
