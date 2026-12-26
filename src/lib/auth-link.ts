import { apiOrigin } from '@/lib/api-config';
import { supabase } from '@/lib/supabase';
import { log } from '@/lib/posthog';

export type AuthLinkParams = {
  token?: string;
  verified?: string;
  code?: string;
  error?: string;
  error_code?: string;
  error_description?: string;
};

export type AuthLinkResult = { status: 'success' } | { status: 'error'; code?: string; description?: string };

export async function resolveAuthLink(params: AuthLinkParams): Promise<AuthLinkResult> {
  if (params.error || params.error_code) {
    return { status: 'error', code: params.error_code, description: params.error_description };
  }

  if (apiOrigin()) return params.token || params.verified === 'true' ? { status: 'success' } : { status: 'error' };
  if (!params.code) {
    return { status: 'error' };
  }

  const { error } = await supabase.auth.exchangeCodeForSession(params.code);
  if (error) {
    log.warn('auth link exchange failed', { code: error.code ?? 'unknown' });
    return { status: 'error', code: error.code, description: error.message };
  }

  return { status: 'success' };
}
