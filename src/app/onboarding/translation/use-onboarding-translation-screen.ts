import { useState } from 'react';
import { useRouter } from 'expo-router';
import { useLocaleStore } from '@/stores/locale';
import { useReaderStore } from '@/stores/reader';
import { TRANSLATIONS, defaultTranslationForLocale, type TranslationId } from '@/types/bible';
import { capture } from '@/lib/posthog';

export default function useOnboardingTranslationScreen() {
  const router = useRouter();
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const current = useReaderStore((s) => s.translationId);
  const setTranslation = useReaderStore((s) => s.setTranslation);
  const preferred = defaultTranslationForLocale(locale);
  const options = Object.values(TRANSLATIONS)
    .filter((t) => t.lang === locale && t.tier === 'free')
    .sort((a, b) => Number(b.id === preferred) - Number(a.id === preferred));
  const [choice, handleSelect] = useState<TranslationId>(current);
  const selected = options.some((t) => t.id === choice) ? choice : preferred;
  const handleContinue = () => {
    if (selected !== current) setTranslation(selected);
    capture('onboarding_step_completed', { step: 'translation', step_index: 2 });
    router.push('/onboarding/preferences');
  };
  return {
    options,
    selected,
    handleSelect,
    handleContinue,
    handleBack: () => (router.canGoBack() ? router.back() : router.replace('/onboarding')),
  };
}
