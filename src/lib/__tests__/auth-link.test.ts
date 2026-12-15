import { resolveAuthLink } from '../auth-link';
import { supabase } from '../supabase';
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { exchangeCodeForSession: jest.fn() } } }));
afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
});
it('accepts a Better Auth recovery token only in API mode, without exchanging a Supabase code', async () => {
  expect(await resolveAuthLink({ token: 'reset' })).toEqual({ status: 'error' });
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  expect(await resolveAuthLink({ token: 'reset' })).toEqual({ status: 'success' });
  expect((await resolveAuthLink({ token: 'reset', error: 'INVALID_TOKEN' })).status).toBe('error');
  expect((await resolveAuthLink({ code: 'legacy' })).status).toBe('error');
  expect(supabase.auth.exchangeCodeForSession).not.toHaveBeenCalled();
});
