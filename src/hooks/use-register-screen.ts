import { useSocialAuth } from '@/hooks/use-social-auth';
import { useAuthExit } from '@/hooks/use-auth-exit';
import { useState } from 'react';
import { useRegister } from '@/hooks';
import { useTranslate } from '@/i18n';
import Toast from 'react-native-toast-message';

export function useRegisterScreen() {
  const translate = useTranslate();
  const registerMutation = useRegister();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const exitAuth = useAuthExit();
  const social = useSocialAuth(exitAuth, 'errors.registerFailed');

  const handleRegister = (data: { email: string; password: string; firstName: string; lastName: string }) => {
    registerMutation.mutate(data, {
      onSuccess: ({ needsConfirmation }) => {
        if (needsConfirmation) {
          setSubmittedEmail(data.email);
          return;
        }
        exitAuth();
      },
      onError: () => {
        Toast.show({
          type: 'error',
          text1: translate('errors.registerFailed'),
        });
      },
    });
  };

  return {
    exitAuth,
    handleRegister,
    handleGoogleRegister: social.google,
    handleAppleRegister: social.apple,
    isLoading: registerMutation.isPending || social.isLoading,
    needsConfirmation: submittedEmail !== null,
    submittedEmail,
  };
}
