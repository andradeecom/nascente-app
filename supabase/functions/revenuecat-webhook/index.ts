// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import { createClient } from 'jsr:@supabase/supabase-js@2';

const GRANT_EVENTS = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'NON_RENEWING_PURCHASE']);
const REVOKE_EVENTS = new Set(['EXPIRATION', 'SUBSCRIPTION_PAUSED']);

const PRO_ENTITLEMENT = 'pro';

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const expected = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
  const provided = req.headers.get('Authorization');
  if (!expected || provided !== expected) {
    return new Response('Unauthorized', { status: 401 });
  }

  let body: { event?: Record<string, unknown> };
  try {
    body = await req.json();
  } catch {
    return new Response('Bad request', { status: 400 });
  }
  const event = body.event ?? {};
  const type = String(event.type ?? '');
  const appUserId = event.app_user_id as string | undefined;
  const entitlementIds = (event.entitlement_ids as string[] | null) ?? [];

  if (!appUserId) {
    return new Response('Missing app_user_id', { status: 400 });
  }

  if (appUserId.startsWith('$RCAnonymousID:')) {
    return new Response(JSON.stringify({ ok: true, skipped: 'anonymous' }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const touchesPro = entitlementIds.length === 0 || entitlementIds.includes(PRO_ENTITLEMENT);
  let nextTier: 'free' | 'pro' | null = null;
  if (GRANT_EVENTS.has(type) && touchesPro) nextTier = 'pro';
  else if (REVOKE_EVENTS.has(type) && touchesPro) nextTier = 'free';

  if (nextTier === null) {
    return new Response(JSON.stringify({ ok: true, ignored: type }), {
      headers: { 'Content-Type': 'application/json' },
    });
  }

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  let update: { tier: 'free' | 'pro'; pro_since?: string | null } = { tier: nextTier };

  if (nextTier === 'pro') {
    const { data: current } = await admin.from('profiles').select('tier').eq('id', appUserId).maybeSingle();
    if (current?.tier !== 'pro') {
      const purchasedAtMs = event.purchased_at_ms as number | undefined;
      update.pro_since = purchasedAtMs ? new Date(purchasedAtMs).toISOString() : new Date().toISOString();
    }
  } else {
    update.pro_since = null;
  }

  const { error } = await admin.from('profiles').update(update).eq('id', appUserId);

  if (error) {
    console.error('profiles tier update failed', { appUserId, nextTier, error });
    return new Response('Update failed', { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true, appUserId, tier: nextTier }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
