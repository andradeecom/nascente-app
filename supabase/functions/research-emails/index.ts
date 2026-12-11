// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
// Interim home for the research emails. Meant to move to the Nascente backend (see Linear backend project).
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import * as React from 'npm:react@19.2.8';
import { render } from 'npm:@react-email/render@2.1.0';
import { Resend } from 'npm:resend@6.18.1';
import { createClient } from 'jsr:@supabase/supabase-js@2';
import { ResearchEmail } from './ResearchEmail.tsx';
import { COPY, resolveLocale } from './copy.ts';

const REPLY_TO = 'info@nascente.app';
const KINDS = ['free', 'pro'];
const DEFAULT_LIMIT = 50;

const encoder = new TextEncoder();

async function sign(userId) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(Deno.env.get('RESEARCH_EMAIL_UNSUB_SECRET')),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, encoder.encode(userId)));
  return btoa(String.fromCharCode(...sig)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function safeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function text(status, body) {
  return new Response(body, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}

function json(status, payload) {
  return new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
}

function adminClient() {
  return createClient(Deno.env.get('SUPABASE_URL'), Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
}

const SITE_URL = 'https://nascente.app';
const ALLOWED_ORIGINS = [SITE_URL, 'https://www.nascente.app'];

function corsHeaders(req) {
  const origin = req.headers.get('origin');
  return {
    'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : SITE_URL,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
}

async function handleUnsubscribe(req, url) {
  const CORS = corsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (req.method === 'GET') return Response.redirect(`${SITE_URL}/pt/unsubscribe${url.search}`, 302);

  const userId = url.searchParams.get('u') ?? '';
  const sig = url.searchParams.get('s') ?? '';
  if (!userId || !sig || !safeEqual(await sign(userId), sig)) {
    return new Response(COPY.pt.common.invalidLink, { status: 400, headers: CORS });
  }

  const { error } = await adminClient()
    .from('research_email_optouts')
    .upsert({ user_id: userId }, { onConflict: 'user_id', ignoreDuplicates: true });
  if (error) {
    console.error('research opt-out failed', error);
    return new Response('Error', { status: 500, headers: CORS });
  }
  return new Response('ok', { status: 200, headers: CORS });
}

async function deliver(resend, from, kind, candidate) {
  const locale = resolveLocale(candidate.locale);
  const copy = COPY[locale][kind];
  const common = COPY[locale].common;

  const query = `u=${candidate.user_id}&s=${await sign(candidate.user_id)}`;
  const unsubscribeUrl = `${SITE_URL}/${locale}/unsubscribe?${query}`;
  const oneClickUrl = `${Deno.env.get('SUPABASE_URL')}/functions/v1/research-emails/unsubscribe?${query}`;

  const html = await render(
    React.createElement(ResearchEmail, {
      greeting: copy.greeting(candidate.first_name),
      intro: copy.intro,
      questions: copy.questions,
      outro: copy.outro,
      signOff: copy.signOff,
      author: common.author,
      brand: common.brand,
      footerNote: common.unsubscribeNote,
      unsubscribeLabel: common.unsubscribe,
      unsubscribeUrl,
    })
  );
  const { error } = await resend.emails.send({
    from,
    to: [candidate.email],
    replyTo: REPLY_TO,
    subject: copy.subject,
    html,
    headers: {
      'List-Unsubscribe': `<${oneClickUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
  if (error) throw error;
}

async function sendOne(resend, admin, from, kind, candidate) {
  const { error: claimError, data: claimed } = await admin
    .from('research_email_sends')
    .upsert({ user_id: candidate.user_id, kind }, { onConflict: 'user_id,kind', ignoreDuplicates: true })
    .select();
  if (claimError) throw claimError;
  if (!claimed?.length) return false;

  try {
    await deliver(resend, from, kind, candidate);
    return true;
  } catch (error) {
    await admin.from('research_email_sends').delete().eq('user_id', candidate.user_id).eq('kind', kind);
    throw error;
  }
}

async function handleRun(req) {
  const cronSecret = Deno.env.get('RESEARCH_EMAILS_CRON_SECRET');
  if (!cronSecret || req.headers.get('x-cron-secret') !== cronSecret) return text(401, 'Unauthorized');

  const from = Deno.env.get('RESEARCH_EMAIL_FROM') ?? Deno.env.get('AUTH_EMAIL_FROM');
  if (!from || !Deno.env.get('RESEND_API_KEY') || !Deno.env.get('RESEARCH_EMAIL_UNSUB_SECRET')) {
    console.error('research-emails misconfigured');
    return json(500, { error: 'Not configured' });
  }

  const body = await req.json().catch(() => ({}));
  if (body.test_to) {
    const kind = KINDS.includes(body.kind) ? body.kind : 'free';
    const resendClient = new Resend(Deno.env.get('RESEND_API_KEY'));
    try {
      await deliver(resendClient, from, kind, {
        user_id: '00000000-0000-0000-0000-000000000000',
        email: body.test_to,
        locale: body.locale,
        first_name: body.first_name ?? '',
      });
      return json(200, { test: true, to: body.test_to, kind });
    } catch (error) {
      console.error('research test send failed', error);
      return json(500, { error: String(error?.message ?? error) });
    }
  }

  const limit = Number(Deno.env.get('RESEARCH_EMAILS_MAX_PER_RUN') ?? DEFAULT_LIMIT);
  const resend = new Resend(Deno.env.get('RESEND_API_KEY'));
  const admin = adminClient();
  const result = { sent: { free: 0, pro: 0 }, failed: 0 };

  for (const kind of KINDS) {
    const { data, error } = await admin.rpc('research_email_candidates', { p_kind: kind, p_limit: limit });
    if (error) {
      console.error('candidate query failed', { kind, error });
      result.failed++;
      continue;
    }
    for (const candidate of data ?? []) {
      try {
        if (await sendOne(resend, admin, from, kind, candidate)) result.sent[kind]++;
      } catch (error) {
        console.error('research send failed', { kind, userId: candidate.user_id, error });
        result.failed++;
      }
    }
  }

  return json(200, result);
}

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  if (url.pathname.endsWith('/unsubscribe')) return handleUnsubscribe(req, url);
  if (req.method !== 'POST') return text(405, 'Method not allowed');
  return handleRun(req);
});
