import { useSocialAuth } from '@/hooks/use-social-auth';
import { useAuthExit } from '@/hooks/use-auth-exit';
import { useLogin, useMockLogin } from '@/hooks';
import { useTranslate } from '@/i18n';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';

export function useLoginScreen(onboarding = false) {
  const translate = useTranslate();
  const router = useRouter();
  const loginMutation = useLogin();
  const mockLogin = useMockLogin();

  const exitAuth = useAuthExit();
  const social = useSocialAuth(exitAuth, 'errors.loginFailed');

  const handleLogin = (email: string, password: string) => {
    loginMutation.mutate(
      { email, password },
      {
        onSuccess: exitAuth,
        onError: (error) => {
          const unverified =
            error.message === 'EMAIL_NOT_VERIFIED' || ('code' in error && error.code === 'email_not_confirmed');
          Toast.show({
            type: 'error',
            text1: translate(unverified ? 'register.confirmEmailTitle' : 'errors.loginFailed'),
          });
        },
      }
    );
  };

  const handleForgotPassword = () => {
    router.push(onboarding ? '/onboarding/account/forgot-password' : '/forgot-password');
  };

  const handleMockLogin = () => {
    mockLogin();
    exitAuth();
  };

  return {
    exitAuth,
    handleLogin,
    handleGoogleLogin: social.google,
    handleAppleLogin: social.apple,
    handleForgotPassword,
    mockLogin: handleMockLogin,
    isLoading: loginMutation.isPending || social.isLoading,
  };
}
