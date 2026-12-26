import { useOnboardingStore } from '@/stores/onboarding';
import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useResetPassword } from '@/hooks';
import { resolveAuthLink, type AuthLinkParams } from '@/lib/auth-link';
import { translate } from '@/i18n';

type LinkStatus = 'resolving' | 'ready' | 'error';

export default function useResetPasswordScreen() {
  const params = useLocalSearchParams<AuthLinkParams>();
  const [linkStatus, setLinkStatus] = useState<LinkStatus>('resolving');
  const resetPasswordMutation = useResetPassword(params.token);
  // A PKCE code can be exchanged only once.
  const resolvedRef = useRef(false);

  const { token, code, error: linkError, error_code: errorCode, error_description: errorDescription } = params;

  useEffect(() => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;

    resolveAuthLink({ token, code, error: linkError, error_code: errorCode, error_description: errorDescription }).then(
      (result) => {
        setLinkStatus(result.status === 'success' ? 'ready' : 'error');
        if (result.status === 'error' && __DEV__) {
          console.warn('[reset-password] auth link error', result.code, result.description);
        }
      }
    );
  }, [token, code, linkError, errorCode, errorDescription]);

  const handleSubmit = (password: string) => {
    resetPasswordMutation.mutate(password, {
      onSuccess: () => {
        Toast.show({
          type: 'success',
          text1: translate('resetPassword.successTitle'),
        });
        router.replace(useOnboardingStore.getState().hasCompleted ? '/login' : '/onboarding/account/login');
      },
      onError: (error) => {
        Toast.show({
          type: 'error',
          text1: translate('errors.resetPasswordFailed'),
          text2: error instanceof Error ? error.message : translate('errors.generic'),
        });
      },
    });
  };

  const handleGoToForgotPassword = () =>
    router.replace(
      useOnboardingStore.getState().hasCompleted ? '/forgot-password' : '/onboarding/account/forgot-password'
    );

  return {
    linkStatus,
    handleSubmit,
    handleGoToForgotPassword,
    isLoading: resetPasswordMutation.isPending,
  };
}
