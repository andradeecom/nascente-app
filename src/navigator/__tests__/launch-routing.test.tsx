import { Text } from 'react-native';
import useOnboardingWelcomeScreen from '@/app/onboarding/welcome/use-onboarding-welcome-screen';
import useOnboardingAccountScreen from '@/app/onboarding/account/use-onboarding-account-screen';
import useOnboardingLoginScreen from '@/app/onboarding/account/login/use-onboarding-login-screen';
import WelcomeLayout from '@/app/onboarding/welcome/_layout';
import AccountLayout from '@/app/onboarding/account/_layout';
import { fireEvent, renderRouter } from 'expo-router/testing-library';
import { Stack } from 'expo-router';
import { RootNavigator } from '@/navigator/root-navigator';
import { useOnboardingStore } from '@/stores/onboarding';
import useConfirmEmailScreen from '@/app/(auth)/confirm-email/use-confirm-email-screen';
import useResetPasswordScreen from '@/app/(auth)/reset-password/use-reset-password-screen';
import AuthLayout from '@/app/(auth)/_layout';
import OnboardingLayout from '@/app/onboarding/_layout';

jest.unmock('expo-router');
jest.mock('@/hooks', () => ({
  useHydrate: () => true,
  useLogin: () => ({ mutate: (_input: unknown, callbacks: { onSuccess(): void }) => callbacks.onSuccess() }),
  useResetPassword: () => ({ mutate: (_password: string, callbacks: { onSuccess(): void }) => callbacks.onSuccess() }),
  useAppleLogin: jest.fn(),
  useGoogleLogin: jest.fn(),
  useMockLogin: jest.fn(),
  useSync: jest.fn(),
  useAnalytics: jest.fn(),
  useOtaUpdate: jest.fn(),
}));
jest.mock('@/stores/theme', () => ({ useThemeStore: () => 'light' }));
jest.mock('@/components/organisms', () => ({
  SplashScreen: ({ onFinish }: { onFinish: () => void }) => {
    jest.requireActual('react').useEffect(onFinish, []);
    return null;
  },
}));

function Account() {
  const { handleSkip } = useOnboardingAccountScreen();
  return <Text onPress={handleSkip}>Skip</Text>;
}
function Login() {
  const { handleLogin } = useOnboardingLoginScreen();
  return <Text onPress={() => handleLogin('tester@example.test', 'fixture')}>Login</Text>;
}
function Welcome() {
  const { handleStartReading } = useOnboardingWelcomeScreen();
  return <Text onPress={handleStartReading}>Read</Text>;
}
function ConfirmEmail() {
  const { status, handleContinue } = useConfirmEmailScreen();
  return status === 'success' ? <Text onPress={handleContinue}>Continue</Text> : null;
}
function ResetPassword() {
  const { linkStatus, handleSubmit } = useResetPasswordScreen();
  return linkStatus === 'ready' ? <Text onPress={() => handleSubmit('fixture')}>Continue</Text> : null;
}
const page = () => null;
const routes = {
  _layout: RootNavigator,
  '(tabs)/_layout': () => <Stack />,
  '(tabs)/index': page,
  '(tabs)/settings/index': page,
  '(auth)/_layout': AuthLayout,
  '(auth)/login/index': page,
  '(auth)/forgot-password/index': page,
  '(auth)/register/index': page,
  '(auth)/reset-password/index': ResetPassword,
  '(auth)/confirm-email/index': ConfirmEmail,
  'onboarding/_layout': OnboardingLayout,
  'onboarding/index': page,
  'onboarding/account/_layout': AccountLayout,
  'onboarding/account/index': Account,
  'onboarding/account/login/index': Login,
  'onboarding/welcome/_layout': WelcomeLayout,
  'onboarding/welcome/index': Welcome,
  'paywall/index': page,
  'share-verse/index': page,
};
beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  useOnboardingStore.setState({ hasCompleted: false, hasHydrated: true });
});
afterEach(() => {
  delete process.env.EXPO_PUBLIC_API_URL;
  jest.useRealTimers();
});
it('starts first-time API users in onboarding', async () => {
  const app = await renderRouter(routes);
  expect(app.getPathname()).toBe('/onboarding');
});
it.each(['/reset-password?token=fixture', '/confirm-email?verified=true'])(
  'handles %s before onboarding',
  async (initialUrl) => {
    const app = await renderRouter(routes, { initialUrl });
    await fireEvent.press(app.getByText('Continue'));
    expect(app.getPathname()).toBe('/onboarding/account/login');
  }
);
it('opens Home on return visits', async () => {
  useOnboardingStore.setState({ hasCompleted: true });
  const app = await renderRouter(routes);
  expect(app.getSegments()).toEqual(['(tabs)']);
});
it.each([
  ['/onboarding/account', 'Skip'],
  ['/onboarding/account/login', 'Login'],
])('can finish onboarding from %s', async (initialUrl, action) => {
  const app = await renderRouter(routes, { initialUrl });
  await fireEvent.press(app.getByText(action));
  expect(app.getPathname()).toBe('/onboarding/welcome');
  await fireEvent.press(app.getByText('Read'));
  expect(app.getSegments()).toEqual(['(tabs)']);
});
it('keeps regular login out of the onboarding stack', async () => {
  const app = await renderRouter(routes, { initialUrl: '/login' });
  expect(app.getPathname()).toBe('/onboarding');
});
it('keeps regular login available after onboarding', async () => {
  useOnboardingStore.setState({ hasCompleted: true });
  const app = await renderRouter(routes, { initialUrl: '/login' });
  expect(app.getPathname()).toBe('/login');
});
it('keeps the original Supabase first launch', async () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  const app = await renderRouter(routes);
  expect(app.getPathname()).toBe('/onboarding');
});
