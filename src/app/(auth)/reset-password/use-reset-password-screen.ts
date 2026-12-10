import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useResetPassword } from '@/hooks/use-auth';
import { resolveAuthLink, type AuthLinkParams } from '@/lib/auth-link';
import { translate } from '@/i18n';

type LinkStatus = 'resolving' | 'ready' | 'error';

export default function useResetPasswordScreen() {
  const params = useLocalSearchParams<AuthLinkParams>();
  const [linkStatus, setLinkStatus] = useState<LinkStatus>('resolving');
  const resetPasswordMutation = useResetPassword();
  // A PKCE code can be exchanged only once.
  const resolvedRef = useRef(false);

  const { code, error: linkError, error_code: errorCode, error_description: errorDescription } = params;

  useEffect(() => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;

    resolveAuthLink({ code, error: linkError, error_code: errorCode, error_description: errorDescription }).then(
      (result) => {
        setLinkStatus(result.status === 'success' ? 'ready' : 'error');
        if (result.status === 'error' && __DEV__) {
          console.warn('[reset-password] auth link error', result.code, result.description);
        }
      }
    );
  }, [code, linkError, errorCode, errorDescription]);

  const handleSubmit = (password: string) => {
    resetPasswordMutation.mutate(password, {
      onSuccess: () => {
        Toast.show({
          type: 'success',
          text1: translate('resetPassword.successTitle'),
        });
        router.replace('/login');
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

  const handleGoToForgotPassword = () => router.replace('/forgot-password');

  return {
    linkStatus,
    handleSubmit,
    handleGoToForgotPassword,
    isLoading: resetPasswordMutation.isPending,
  };
}
