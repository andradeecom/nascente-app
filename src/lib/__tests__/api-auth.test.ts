import { saveReconciledTier } from '../api-snapshot';
import { profile, requestRecovery, resetPassword, login, restoreSession, reconnect } from '@/lib/api-auth';
import { apiUserId, bindSession } from '@/lib/api';
const mockSession = jest
  .fn()
  .mockResolvedValue({ data: { user: { id: 'u', email: 'a@example.org', name: 'Ana Alves' } } });
const mockReset = jest.fn().mockResolvedValue({ data: { status: true } });
const mockRequest = jest.fn().mockResolvedValue({ data: { status: true } });
jest.mock('better-auth/client', () => ({
  createAuthClient: () => ({
    requestPasswordReset: mockRequest,
    resetPassword: mockReset,
    signIn: { email: async () => ({ data: { user: { id: 'u' } } }) },
    getCookie: async () => 'session=x',
    getSession: mockSession,
  }),
}));
jest.mock('@better-auth/expo/client', () => ({ expoClient: jest.fn() }));
jest.mock('expo-secure-store', () => ({
  getItemAsync: async () => JSON.stringify({ id: 'u', firstName: 'Ana', tier: 'pro' }),
  deleteItemAsync: jest.fn(),
  setItemAsync: jest.fn(),
}));
beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
});
afterEach(() => {
  bindSession(null);
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.restoreAllMocks();
});
it('sends a localized recovery link and submits the token with the new password', async () => {
  await requestRecovery('a@example.org', 'pt');
  expect(mockRequest).toHaveBeenCalledWith(
    { email: 'a@example.org', redirectTo: 'nascenteapp://reset-password?locale=pt' },
    expect.objectContaining({ headers: { 'Accept-Language': 'pt' } })
  );
  await resetPassword('fresh-password', 'token');
  expect(mockReset).toHaveBeenCalledWith({ newPassword: 'fresh-password', token: 'token' });
});
it('binds the signed-in user and loads the profile using its session', async () => {
  const fetch = jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(
      Response.json({ id: 'u', email: 'a@example.org', name: 'Ana Alves', avatar_url: 'private-url', tier: 'pro' })
    );
  const user = await login('a@example.org', 'password');
  expect(apiUserId()).toBe('u');
  expect(user).toMatchObject({ firstName: 'Ana', lastName: 'Alves', profileImageUrl: 'private-url' });
  expect(fetch).toHaveBeenCalledWith(
    'https://api.example.test/v1/me',
    expect.objectContaining({ headers: { Cookie: 'session=x' } })
  );
});
it('never binds a cookie that belongs to a different profile', async () => {
  jest
    .spyOn(globalThis, 'fetch')
    .mockResolvedValue(Response.json({ id: 'other', name: 'Other', email: 'other@example.org' }));
  await expect(login('a@example.org', 'password')).rejects.toThrow('SESSION_CHANGED');
  expect(apiUserId()).toBeUndefined();
});
it('restores a cached identity offline without any network check or permission to write', async () => {
  mockSession.mockClear();
  const send = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  const user = await restoreSession(jest.fn());
  expect(mockSession).not.toHaveBeenCalled();
  expect(send).not.toHaveBeenCalled();
  expect(user).toMatchObject({ id: 'u', tier: 'pro' });
  expect(apiUserId()).toBeUndefined();
});
it('discards the cached identity when reconnect finds a rejected session', async () => {
  const expired = jest.fn();
  await restoreSession(expired);
  mockSession.mockResolvedValueOnce({ data: null, error: { status: 401 } });
  await reconnect('u');
  expect(expired).toHaveBeenCalledTimes(1);
  expect(apiUserId()).toBeUndefined();
});

it('keeps an edited profile when a purchase updates the tier during the edit', async () => {
  bindSession({ id: 'u', cookie: 'fixture' });
  const edited = { id: 'u', email: 'a@example.org', name: 'Ana Alves', tier: 'free' };
  const request = jest
    .spyOn(globalThis, 'fetch')
    .mockImplementationOnce(async () => {
      await saveReconciledTier({ id: 'u', email: edited.email, firstName: 'Ana', lastName: '', tier: 'pro' });
      return Response.json(edited);
    })
    .mockResolvedValueOnce(Response.json({ ...edited, tier: 'pro' }));
  expect(await profile('u', { name: 'Ana Alves' })).toMatchObject({ lastName: 'Alves', tier: 'pro' });
  expect(request.mock.calls.map(([, options]) => options?.method)).toEqual(['PATCH', 'GET']);
});
