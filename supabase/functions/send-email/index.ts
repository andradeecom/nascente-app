// @ts-nocheck — Deno edge function; type-checked by Deno at deploy, not the app's tsserver.
import 'jsr:@supabase/functions-js/edge-runtime.d.ts';
import * as React from 'npm:react@19.2.8';
import { render } from 'npm:@react-email/render@2.1.0';
import { Resend } from 'npm:resend@6.18.1';
import { Webhook } from 'https://esm.sh/standardwebhooks@1.0.0';
import { AuthEmail } from './AuthEmail.tsx';
import { COPY, CODE_ACTION_TYPES, SUPPORTED_ACTION_TYPES, resolveLocale } from './copy.ts';

const resend = new Resend(Deno.env.get('RESEND_API_KEY'));

function buildConfirmationUrl(emailData) {
  const params = new URLSearchParams({
    token: emailData.token_hash,
    type: emailData.email_action_type,
  });
  if (emailData.redirect_to) params.set('redirect_to', emailData.redirect_to);

  return `${Deno.env.get('SUPABASE_URL')}/auth/v1/verify?${params.toString()}`;
}

function localeFromRedirect(redirectTo) {
  if (!redirectTo || typeof redirectTo !== 'string') return null;
  const query = redirectTo.split('?')[1];
  if (!query) return null;
  const match = query.match(/(?:^|&)locale=([^&#]*)/);
  return match ? decodeURIComponent(match[1]) : null;
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const hookSecret = Deno.env.get('SEND_EMAIL_HOOK_SECRET');
  const fromAddress = Deno.env.get('AUTH_EMAIL_FROM');

  if (!hookSecret || !fromAddress || !Deno.env.get('RESEND_API_KEY')) {
    console.error('send-email misconfigured: missing SEND_EMAIL_HOOK_SECRET, RESEND_API_KEY or AUTH_EMAIL_FROM');
    return jsonResponse(500, { error: { http_code: 500, message: 'Email service not configured' } });
  }

    // Raw text: the webhook signature covers the exact bytes.
  const payload = await req.text();
  const headers = Object.fromEntries(req.headers);

  let user;
  let email_data;
  try {
    const webhook = new Webhook(hookSecret.replace('v1,whsec_', ''));
    ({ user, email_data } = webhook.verify(payload, headers));
  } catch (error) {
    console.error('webhook signature verification failed', error);
    return jsonResponse(401, { error: { http_code: 401, message: 'Invalid signature' } });
  }

  const actionType = email_data?.email_action_type;

  if (!SUPPORTED_ACTION_TYPES.includes(actionType)) {
    console.log('send-email: ignoring unhandled action type', actionType);
    return jsonResponse(200, {});
  }

  const locale = resolveLocale(localeFromRedirect(email_data?.redirect_to) ?? user?.user_metadata?.locale);
  const localeCopy = COPY[locale];
  const copy = localeCopy[actionType];

  const isCode = CODE_ACTION_TYPES.includes(actionType);
  const confirmationUrl = isCode ? null : buildConfirmationUrl(email_data);

  const targetEmail = user?.new_email ?? email_data?.new_email ?? user?.email ?? '';
  const body = copy.body.map((line) => line.replace('{{email}}', targetEmail));

  let html;
  try {
    html = await render(
      React.createElement(AuthEmail, {
        heading: copy.heading,
        body,
        actionLabel: copy.action,
        actionUrl: confirmationUrl,
        token: isCode ? email_data.token : null,
        common: localeCopy.common,
      })
    );
  } catch (error) {
    console.error('template render failed', { actionType, locale, error });
    return jsonResponse(500, { error: { http_code: 500, message: 'Failed to render email' } });
  }

  const recipient = actionType === 'email_change_new' ? targetEmail : (user?.email ?? targetEmail);

  const { error } = await resend.emails.send({
    from: fromAddress,
    to: [recipient],
    subject: copy.subject,
    html,
  });

  if (error) {
    console.error('resend send failed', { actionType, locale, error });
    return jsonResponse(500, { error: { http_code: 500, message: 'Failed to send email' } });
  }

  return jsonResponse(200, {});
});
