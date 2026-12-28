import Toast from 'react-native-toast-message';
import { useAppleLogin, useGoogleLogin } from '@/hooks';
import { useTranslate } from '@/i18n';

export function useSocialAuth(onSuccess: () => void, failure: 'errors.loginFailed' | 'errors.registerFailed') {
  const google = useGoogleLogin();
  const apple = useAppleLogin();
  const translate = useTranslate();
  const onError = (error: Error) => {
    if (error.message === 'Google sign-in was cancelled' || ('code' in error && error.code === 'ERR_REQUEST_CANCELED'))
      return;
    Toast.show({ type: 'error', text1: translate(failure) });
  };
  return {
    google: () => google.mutate(undefined, { onSuccess, onError }),
    apple: () => apple.mutate(undefined, { onSuccess, onError }),
    isLoading: google.isPending || apple.isPending,
  };
}
