import { useOnboardingStore } from '@/stores/onboarding';
import { useAuthStore } from '@/stores/auth';
import { useRouter } from 'expo-router';
import { THEME_OPTIONS, useThemeStore, type ThemeName } from '@/stores/theme';
import { FONT_SIZE_OPTIONS, useReaderStore } from '@/stores/reader';
import { typography } from '@/theme/typography';
import { capture } from '@/lib/posthog';

export default function useOnboardingPreferencesScreen() {
  const router = useRouter();
  const signedIn = useAuthStore((s) => s.isAuthenticated);
  const translationId = useReaderStore((s) => s.translationId);
  const complete = useOnboardingStore((s) => s.complete);
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.setTheme);
  const fontSize = useReaderStore((s) => s.fontSize);
  const setFontSize = useReaderStore((s) => s.setFontSize);

  const fontSizeIndex = Math.max(0, FONT_SIZE_OPTIONS.indexOf(fontSize));
  const fontSizePt = typography.reader.sizes[fontSize];
  const fontLineHeight = fontSizePt * typography.reader.lineHeightMultipliers[fontSize];

  const handleSelectTheme = (name: ThemeName) => setTheme(name);

  const handleSelectFontSize = (index: number) => {
    const next = FONT_SIZE_OPTIONS[index];
    if (next) setFontSize(next);
  };

  const handleFinish = () => {
    if (useOnboardingStore.getState().hasCompleted) return;
    if (!signedIn) capture('onboarding_account_choice', { choice: 'guest' });
    capture('onboarding_step_completed', { step: 'preferences', step_index: 3 });
    capture('onboarding_completed', { entry: 'read' });
    complete();
    router.replace('/(tabs)');
  };

  const handleBack = () => (router.canGoBack() ? router.back() : router.replace('/onboarding/translation'));

  return {
    handleAuth: signedIn ? undefined : () => router.push('/onboarding/account/login'),
    translationId,
    theme,
    themeOptions: THEME_OPTIONS,
    fontSizeIndex,
    fontSizeSteps: FONT_SIZE_OPTIONS.length,
    fontSizePt,
    fontLineHeight,
    handleSelectTheme,
    handleSelectFontSize,
    handleFinish,
    handleBack,
  };
}
