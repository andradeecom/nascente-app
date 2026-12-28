import { useEffect } from 'react';
import { useRouter } from 'expo-router';
import { hapticSelect } from '@/lib/haptics';
import { capture } from '@/lib/posthog';
import { useLocaleStore } from '@/stores/locale';
import { LOCALE_OPTIONS, type Locales } from '@/types/locales';

export default function useOnboardingScreen() {
  const router = useRouter();
  const selected = useLocaleStore((s) => s.locale) ?? 'pt';
  const setLocale = useLocaleStore((s) => s.setLocale);
  useEffect(() => {
    capture('onboarding_started');
  }, []);

  const handleSelect = (locale: Locales) => {
    hapticSelect();
    setLocale(locale);
  };

  const handleStart = () => {
    setLocale(selected);
    capture('onboarding_step_completed', { step: 'language', step_index: 1 });
    router.push('/onboarding/translation');
  };

  return { selected, languages: LOCALE_OPTIONS, handleSelect, handleStart };
}
