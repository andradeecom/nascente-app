import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { OnboardingScreen } from '@/components/organisms';
import { PassagePreview } from '@/components/molecules';
import { useTranslate } from '@/i18n';
import useOnboardingPreferencesScreen from './use-onboarding-preferences-screen';

export default function OnboardingPreferencesScreen() {
  const {
    translationId,
    theme,
    themeOptions,
    fontSizeIndex,
    fontSizeSteps,
    fontSizePt,
    fontLineHeight,
    handleSelectTheme,
    handleSelectFontSize,
    handleFinish,
    handleBack,
    handleAuth,
  } = useOnboardingPreferencesScreen();
  const t = useTranslate();
  return (
    <OnboardingScreen
      step={3}
      title={t('onboarding.preferences.title')}
      onContinue={handleFinish}
      onBack={handleBack}
      onAuth={handleAuth}
    >
      <PassagePreview translationId={translationId} fontSize={fontSizePt} lineHeight={fontLineHeight} />
      <View style={styles.section}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
          {t('onboarding.preferences.themeLabel')}
        </Text>
        <View style={styles.row}>
          {themeOptions.map((option) => (
            <Button
              key={option}
              label={t(`settings.themeOptions.${option}`)}
              style={styles.option}
              variant={theme === option ? BUTTON_VARIANTS.Primary : BUTTON_VARIANTS.Secondary}
              onPress={() => handleSelectTheme(option)}
              accessibilityRole="radio"
              accessibilityState={{ checked: theme === option }}
            />
          ))}
        </View>
      </View>
      <View style={styles.section}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
          {t('onboarding.preferences.textSizeLabel')}
        </Text>
        <View style={styles.row}>
          <Button
            label="−"
            accessibilityLabel={t('onboarding.preferences.decrease')}
            accessibilityRole="button"
            disabled={fontSizeIndex === 0}
            variant={BUTTON_VARIANTS.Secondary}
            style={styles.adjust}
            onPress={() => handleSelectFontSize(fontSizeIndex - 1)}
          />
          <Text accessibilityLiveRegion="polite" variant={TEXT_VARIANTS.BodyEmphasis}>
            {fontSizePt} pt
          </Text>
          <Button
            label="+"
            accessibilityLabel={t('onboarding.preferences.increase')}
            accessibilityRole="button"
            disabled={fontSizeIndex === fontSizeSteps - 1}
            variant={BUTTON_VARIANTS.Secondary}
            style={styles.adjust}
            onPress={() => handleSelectFontSize(fontSizeIndex + 1)}
          />
        </View>
      </View>
    </OnboardingScreen>
  );
}
const styles = StyleSheet.create((theme) => ({
  section: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[3],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: theme.spacing[3],
  },
  option: { flexGrow: 1, flexBasis: theme.spacing[32], minHeight: theme.spacing[12] },
  adjust: { minWidth: theme.spacing[12], minHeight: theme.spacing[12] },
}));
