import { apiOrigin } from '@/lib/api-config';
import { useAuthExit } from '@/hooks/use-auth-exit';
import { useOnboardingStore } from '@/stores/onboarding';
import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useResetPassword } from '@/hooks';
import { resolveAuthLink, type AuthLinkParams } from '@/lib/auth-link';
import { useTranslate } from '@/i18n';

type LinkStatus = 'resolving' | 'ready' | 'error';

export default function useResetPasswordScreen() {
  const exit = useAuthExit();
  const translate = useTranslate();
  const params = useLocalSearchParams<AuthLinkParams>();
  const [linkStatus, setLinkStatus] = useState<LinkStatus>('resolving');
  const resetPasswordMutation = useResetPassword(params.token);
  // A PKCE code can be exchanged only once.
  const resolvedRef = useRef(false);
  const submitting = useRef(false);

  const { token, code, error: linkError, error_code: errorCode, error_description: errorDescription } = params;

  useEffect(() => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;

    resolveAuthLink({ token, code, error: linkError, error_code: errorCode, error_description: errorDescription }).then(
      (result) => {
        setLinkStatus(result.status === 'success' ? 'ready' : 'error');
      }
    );
  }, [token, code, linkError, errorCode, errorDescription]);

  const handleSubmit = (password: string) => {
    if (linkStatus !== 'ready' || submitting.current) return;
    submitting.current = true;
    resetPasswordMutation.mutate(password, {
      onSuccess: () => {
        Toast.show({
          type: 'success',
          text1: translate('resetPassword.successTitle'),
        });
        if (!apiOrigin()) return exit();
        router.replace(useOnboardingStore.getState().hasCompleted ? '/login' : '/onboarding/account/login');
      },
      onError: (error) => {
        submitting.current = false;
        if (
          error.message === 'INVALID_TOKEN' ||
          ('code' in error && ['session_expired', 'session_not_found'].includes(String(error.code)))
        ) {
          setLinkStatus('error');
          return;
        }
        Toast.show({
          type: 'error',
          text1: translate('changePassword.failedTitle'),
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
