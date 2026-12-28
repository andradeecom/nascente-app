import { useAuthExit } from '@/hooks/use-auth-exit';
import { apiOrigin } from '@/lib/api-config';
import { useOnboardingStore } from '@/stores/onboarding';
import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { resolveAuthLink, type AuthLinkParams } from '@/lib/auth-link';

type Status = 'resolving' | 'success' | 'error';

export default function useConfirmEmailScreen() {
  const params = useLocalSearchParams<AuthLinkParams>();
  const [status, setStatus] = useState<Status>('resolving');
  // A PKCE code can be exchanged only once.
  const resolvedRef = useRef(false);

  const { verified, code, error, error_code: errorCode, error_description: errorDescription } = params;

  useEffect(() => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;

    resolveAuthLink({ verified, code, error, error_code: errorCode, error_description: errorDescription }).then(
      (result) => {
        setStatus(result.status);
      }
    );
  }, [verified, code, error, errorCode, errorDescription]);

  const exit = useAuthExit();
  const handleContinue = () => (apiOrigin() ? handleGoToLogin() : exit());
  const handleGoToLogin = () =>
    router.replace(useOnboardingStore.getState().hasCompleted ? '/login' : '/onboarding/account/login');

  return { status, handleContinue, handleGoToLogin };
}
