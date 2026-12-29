import { OnboardingScreen, OnboardingChoice } from '@/components/organisms';
import { PassagePreview } from '@/components/molecules';
import { useTranslate } from '@/i18n';
import useOnboardingTranslationScreen from './use-onboarding-translation-screen';

export default function OnboardingTranslationScreen() {
  const { options, selected, handleSelect, handleBack, handleContinue } = useOnboardingTranslationScreen();
  const t = useTranslate();
  return (
    <OnboardingScreen
      step={2}
      title={t('onboarding.translation.title')}
      subtitle={t('onboarding.translation.subtitle')}
      onContinue={handleContinue}
      onBack={handleBack}
    >
      {options.map(({ id, label }) => (
        <OnboardingChoice key={id} label={label} selected={id === selected} onSelect={() => handleSelect(id)} />
      ))}
      <PassagePreview translationId={selected} />
    </OnboardingScreen>
  );
}
