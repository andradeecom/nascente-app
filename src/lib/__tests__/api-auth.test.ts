import { requestRecovery, resetPassword, login } from '@/lib/api-auth';
import { apiUserId, bindSession } from '@/lib/api';
const mockReset = jest.fn().mockResolvedValue({ data: { status: true } });
const mockRequest = jest.fn().mockResolvedValue({ data: { status: true } });
jest.mock('better-auth/client', () => ({
  createAuthClient: () => ({
    requestPasswordReset: mockRequest,
    resetPassword: mockReset,
    signIn: { email: async () => ({ data: { user: { id: 'u' } } }) },
    getCookie: async () => 'session=x',
    getSession: async () => ({ data: { user: { id: 'u', email: 'a@example.org', name: 'Ana Alves' } } }),
  }),
}));
jest.mock('@better-auth/expo/client', () => ({ expoClient: jest.fn() }));
jest.mock('expo-secure-store', () => ({ deleteItemAsync: jest.fn(), setItemAsync: jest.fn() }));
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
