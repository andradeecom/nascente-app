import { useState } from 'react';
import { useForgotPassword } from '@/hooks';
import { useTranslate } from '@/i18n';
import Toast from 'react-native-toast-message';

export function useForgotPasswordScreen() {
  const translate = useTranslate();
  const forgotPasswordMutation = useForgotPassword();
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const handleSubmit = (email: string) => {
    forgotPasswordMutation.mutate(email, {
      onSuccess: () => {
        setSubmittedEmail(email);
      },
      onError: () => {
        Toast.show({
          type: 'error',
          text1: translate('errors.resetPasswordFailed'),
        });
      },
    });
  };

  return {
    handleSubmit,
    isLoading: forgotPasswordMutation.isPending,
    isSubmitted: submittedEmail !== null,
    submittedEmail,
  };
}
