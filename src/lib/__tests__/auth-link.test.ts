import { resolveAuthLink } from '../auth-link';
it('accepts dedicated API tokens and rejects invalid links', async () => {
  expect(await resolveAuthLink({ token: 'reset' })).toEqual({ status: 'success' });
  expect((await resolveAuthLink({ token: 'reset', error: 'INVALID_TOKEN' })).status).toBe('error');
  expect((await resolveAuthLink({ code: 'legacy' })).status).toBe('error');
});
