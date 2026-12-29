import { renderHook } from '@testing-library/react-native';
import Toast from 'react-native-toast-message';
import { useLoginScreen } from '@/hooks/use-login-screen';

let mockFailure = new Error();
jest.mock('@/hooks', () => ({
  useLogin: () => ({
    mutate: (_input: unknown, callbacks: { onError(error: Error): void }) => callbacks.onError(mockFailure),
  }),
  useMockLogin: () => jest.fn(),
}));
jest.mock('@/hooks/use-auth-exit', () => ({ useAuthExit: () => jest.fn() }));
jest.mock('@/hooks/use-social-auth', () => ({ useSocialAuth: () => ({}) }));
jest.mock('@/i18n', () => ({ useTranslate: () => (key: string) => key }));
jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));

it.each([
  [new Error('EMAIL_NOT_VERIFIED'), 'register.confirmEmailTitle'],
  [Object.assign(new Error('Email not confirmed'), { code: 'email_not_confirmed' }), 'register.confirmEmailTitle'],
  [new Error('Invalid login credentials'), 'errors.loginFailed'],
])('explains a failed sign-in: %s', async (error, message) => {
  mockFailure = error;
  const { result } = await renderHook(() => useLoginScreen());
  result.current.handleLogin('tester@example.test', 'fixture');
  expect(Toast.show).toHaveBeenCalledWith({ type: 'error', text1: message });
});
