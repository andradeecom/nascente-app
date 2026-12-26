import { apiRequest, bindSession } from '../api';

afterEach(() => {
  bindSession(null);
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});
it('sends only the bound session and discards late results after a user switch', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test/';
  bindSession({ id: 'a', cookie: 'session=a' });
  const send = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => {
    bindSession({ id: 'b', cookie: 'session=b' });
    return Response.json({ rows: [] });
  });
  await expect(apiRequest('/sync/notes', { owner: 'b' })).rejects.toThrow('SESSION_CHANGED');
  expect(send).not.toHaveBeenCalled();
  await expect(apiRequest('/sync/notes', { owner: 'a', body: { changes: [] } })).rejects.toThrow('SESSION_CHANGED');
  expect(send).toHaveBeenCalledWith(
    'https://api.example.test/v1/sync/notes',
    expect.objectContaining({ credentials: 'omit', headers: expect.objectContaining({ Cookie: 'session=a' }) })
  );
});
it('clears only a rejected session, never a transient server failure', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  const expired = jest.fn();
  bindSession({ id: 'a', cookie: 'session=a' }, expired);
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce(Response.json({}, { status: 503 }))
    .mockResolvedValueOnce(Response.json({}, { status: 401 }));
  await expect(apiRequest('/me')).rejects.toMatchObject({ status: 503 });
  expect(expired).not.toHaveBeenCalled();
  await expect(apiRequest('/me')).rejects.toMatchObject({ status: 401 });
  expect(expired).toHaveBeenCalledTimes(1);
});
it('preserves the recent-login code for account deletion', async () => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  bindSession({ id: 'a', cookie: 'session=a' });
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ error: 'Forbidden', message: 'RECENT_LOGIN_REQUIRED' }, { status: 403 }));
  await expect(apiRequest('/me', { method: 'DELETE' })).rejects.toMatchObject({ code: 'RECENT_LOGIN_REQUIRED' });
});
