import { Text } from 'react-native';
import useOnboardingPreferencesScreen from '@/app/onboarding/preferences/use-onboarding-preferences-screen';
import useOnboardingTranslationScreen from '@/app/onboarding/translation/use-onboarding-translation-screen';
import useOnboardingLoginScreen from '@/app/onboarding/account/login/use-onboarding-login-screen';
import PreferencesLayout from '@/app/onboarding/preferences/_layout';
import AccountLayout from '@/app/onboarding/account/_layout';
import { fireEvent, renderRouter } from 'expo-router/testing-library';
import { Stack, useRouter } from 'expo-router';
import { useLoginScreen } from '@/hooks/use-login-screen';
import { RootNavigator } from '@/navigator/root-navigator';
import { useOnboardingStore } from '@/stores/onboarding';
import useConfirmEmailScreen from '@/app/(auth)/confirm-email/use-confirm-email-screen';
import useResetPasswordScreen from '@/app/(auth)/reset-password/use-reset-password-screen';
import AuthLayout from '@/app/(auth)/_layout';
import OnboardingLayout from '@/app/onboarding/_layout';

jest.unmock('expo-router');
jest.mock('@/lib/supabase', () => ({
  supabase: { auth: { exchangeCodeForSession: jest.fn().mockResolvedValue({ error: null }) } },
}));
jest.mock('@/hooks', () => ({
  useHydrate: () => true,
  useLogin: () => ({ mutate: (_input: unknown, callbacks: { onSuccess(): void }) => callbacks.onSuccess() }),
  useResetPassword: () => ({ mutate: (_password: string, callbacks: { onSuccess(): void }) => callbacks.onSuccess() }),
  useAppleLogin: () => ({}),
  useGoogleLogin: () => ({}),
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

function Translation() {
  const { handleContinue } = useOnboardingTranslationScreen();
  return <Text onPress={handleContinue}>Choose</Text>;
}
function Login() {
  const { handleLogin } = useOnboardingLoginScreen();
  return <Text onPress={() => handleLogin('tester@example.test', 'fixture')}>Login</Text>;
}
function Preferences() {
  const { handleFinish, handleAuth } = useOnboardingPreferencesScreen();
  return (
    <>
      <Text onPress={handleFinish}>Read</Text>
      <Text onPress={handleAuth}>Account</Text>
    </>
  );
}
function ConfirmEmail() {
  const { status, handleContinue } = useConfirmEmailScreen();
  return status === 'success' ? <Text onPress={handleContinue}>Continue</Text> : null;
}
function Home() {
  const router = useRouter();
  return <Text onPress={() => router.push('/register')}>Pro</Text>;
}
function Register() {
  const router = useRouter();
  return <Text onPress={() => router.push('/login')}>Sign in instead</Text>;
}
function RegularLogin() {
  const { handleLogin } = useLoginScreen();
  return <Text onPress={() => handleLogin('tester@example.test', 'fixture')}>Sign in</Text>;
}
function ResetPassword() {
  const { linkStatus, handleSubmit, handleGoToForgotPassword } = useResetPasswordScreen();
  if (linkStatus === 'error') return <Text onPress={handleGoToForgotPassword}>Request again</Text>;
  return linkStatus === 'ready' ? <Text onPress={() => handleSubmit('fixture')}>Continue</Text> : null;
}
const page = () => null;
const routes = {
  _layout: RootNavigator,
  '(tabs)/_layout': () => <Stack />,
  '(tabs)/index': Home,
  '(tabs)/settings/index': page,
  '(auth)/_layout': AuthLayout,
  '(auth)/login/index': RegularLogin,
  '(auth)/forgot-password/index': page,
  '(auth)/register/index': Register,
  '(auth)/reset-password/index': ResetPassword,
  '(auth)/confirm-email/index': ConfirmEmail,
  'onboarding/_layout': OnboardingLayout,
  'onboarding/index': page,
  'onboarding/account/_layout': AccountLayout,
  'onboarding/translation/index': Translation,
  'onboarding/account/login/index': Login,
  'onboarding/account/forgot-password/index': page,
  'onboarding/preferences/_layout': PreferencesLayout,
  'onboarding/preferences/index': Preferences,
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
it('lets a guest go directly from translation through preferences to Home', async () => {
  const app = await renderRouter(routes, { initialUrl: '/onboarding/translation' });
  await fireEvent.press(app.getByText('Choose'));
  expect(app.getPathname()).toBe('/onboarding/preferences');
  await fireEvent.press(app.getByText('Read'));
  expect(useOnboardingStore.getState().hasCompleted).toBe(true);
  expect(app.getSegments()).toEqual(['(tabs)']);
});
it('returns from optional sign-in to preferences without completing onboarding', async () => {
  const app = await renderRouter(routes, { initialUrl: '/onboarding/preferences' });
  await fireEvent.press(app.getByText('Account'));
  expect(app.getPathname()).toBe('/onboarding/account/login');
  await fireEvent.press(app.getByText('Login'));
  expect(app.getPathname()).toBe('/onboarding/preferences');
  expect(useOnboardingStore.getState().hasCompleted).toBe(false);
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

it('returns from a nested Pro sign-in to the original Home tab', async () => {
  useOnboardingStore.setState({ hasCompleted: true });
  const app = await renderRouter(routes);
  await fireEvent.press(app.getByText('Pro'));
  await fireEvent.press(app.getByText('Sign in instead'));
  await fireEvent.press(app.getByText('Sign in'));
  expect(app.getSegments()).toEqual(['(tabs)']);
});

it.each([true, false])('allows a new recovery request from an expired cold link in API mode %s', async (api) => {
  if (!api) delete process.env.EXPO_PUBLIC_API_URL;
  const app = await renderRouter(routes, { initialUrl: '/reset-password?error=INVALID_TOKEN' });
  await fireEvent.press(app.getByText('Request again'));
  expect(app.getPathname()).toBe('/onboarding/account/forgot-password');
});

it.each(['reset-password', 'confirm-email'])('resumes preferences after a Supabase %s link', async (route) => {
  delete process.env.EXPO_PUBLIC_API_URL;
  const app = await renderRouter(routes, { initialUrl: '/' + route + '?code=fixture' });
  await fireEvent.press(app.getByText('Continue'));
  expect(app.getPathname()).toBe('/onboarding/preferences');
  expect(useOnboardingStore.getState().hasCompleted).toBe(false);
});
