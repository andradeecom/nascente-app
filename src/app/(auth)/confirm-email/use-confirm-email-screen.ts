import { useEffect, useRef, useState } from 'react';
import { router, useLocalSearchParams } from 'expo-router';
import { resolveAuthLink, type AuthLinkParams } from '@/lib/auth-link';

type Status = 'resolving' | 'success' | 'error';

export default function useConfirmEmailScreen() {
  const params = useLocalSearchParams<AuthLinkParams>();
  const [status, setStatus] = useState<Status>('resolving');
  // A PKCE code can be exchanged only once.
  const resolvedRef = useRef(false);

  const { code, error, error_code: errorCode, error_description: errorDescription } = params;

  useEffect(() => {
    if (resolvedRef.current) return;
    resolvedRef.current = true;

    resolveAuthLink({ code, error, error_code: errorCode, error_description: errorDescription }).then((result) => {
      setStatus(result.status);
      if (result.status === 'error' && __DEV__) {
        console.warn('[confirm-email] auth link error', result.code, result.description);
      }
    });
  }, [code, error, errorCode, errorDescription]);

  const handleContinue = () => router.replace('/(tabs)');
  const handleGoToLogin = () => router.replace('/login');

  return { status, handleContinue, handleGoToLogin };
}
