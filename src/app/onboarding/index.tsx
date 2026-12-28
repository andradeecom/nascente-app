import { StyleSheet } from 'react-native-unistyles';
import { Text, TEXT_VARIANTS, TEXT_COLORS } from '@/components/atoms';
import { OnboardingScreen, OnboardingChoice } from '@/components/organisms';
import { useTranslate } from '@/i18n';
import useOnboardingScreen from './use-onboarding-screen';

export default function OnboardingLanguageScreen() {
  const { selected, languages, handleSelect, handleStart } = useOnboardingScreen();
  const t = useTranslate();
  return (
    <OnboardingScreen
      step={1}
      title={t('onboarding.language.title')}
      subtitle={t('onboarding.language.description')}
      onContinue={handleStart}
    >
      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary} style={styles.label}>
        {t('onboarding.language.subtitle')}
      </Text>
      {languages.map((locale) => (
        <OnboardingChoice
          key={locale}
          label={t(`onboarding.language.options.${locale}.name`)}
          selected={locale === selected}
          onSelect={() => handleSelect(locale)}
        />
      ))}
    </OnboardingScreen>
  );
}
const styles = StyleSheet.create((theme) => ({
  label: {
    paddingVertical: theme.spacing[4],
    paddingHorizontal: theme.spacing[5],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
}));
