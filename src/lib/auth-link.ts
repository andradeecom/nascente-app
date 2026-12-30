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

  return params.token || params.verified === 'true' ? { status: 'success' } : { status: 'error' };
}
