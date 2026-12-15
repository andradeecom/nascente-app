import { apiOrigin } from '@/lib/api-config';

type Session = { id: string; cookie: string };
let session: Session | null = null;
let onExpired: (() => void) | undefined;
export function bindSession(next: Session | null, expired?: () => void) {
  session = next;
  onExpired = expired;
}
export function apiUserId() {
  return session?.id;
}
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly resetAt?: string
  ) {
    super(code);
  }
}
type Options = { owner?: string; guest?: boolean; method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: object };
export async function apiRequest<T>(path: string, options: Options = {}): Promise<T> {
  const origin = apiOrigin();
  if (!origin) throw new Error('API_DISABLED');
  const active = session;
  if (options.owner && active?.id !== options.owner) throw new Error('SESSION_CHANGED');
  if (!active && !options.guest) throw new ApiError(401, 'NOT_AUTHENTICATED');
  const form = options.body instanceof FormData ? options.body : null;
  const abort = new AbortController();
  const timer = setTimeout(() => abort.abort(), 45000);
  try {
    const response = await fetch(origin + '/v1' + path, {
      method: options.method ?? (options.body ? 'POST' : 'GET'),
      credentials: 'omit',
      headers: {
        ...(active && !options.guest ? { Cookie: active.cookie } : {}),
        ...(options.body && !form ? { 'Content-Type': 'application/json' } : {}),
      },
      body: form ?? (options.body ? JSON.stringify(options.body) : undefined),
      signal: abort.signal,
    });
    const result = await response.json().catch(() => null);
    if (active !== session) throw new Error('SESSION_CHANGED');
    if (!response.ok) {
      if (response.status === 401 && !options.guest) onExpired?.();
      const code = result?.error ?? result?.message ?? 'API_ERROR';
      throw new ApiError(response.status, typeof code === 'string' ? code : 'API_ERROR', result?.resetAt);
    }
    if (!result) throw new Error('EMPTY_RESPONSE');
    return result as T;
  } finally {
    clearTimeout(timer);
  }
}
