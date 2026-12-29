import { renderHook, act } from '@testing-library/react-native';
import useOnboardingTranslationScreen from '@/app/onboarding/translation/use-onboarding-translation-screen';
import useOnboardingPreferencesScreen from '@/app/onboarding/preferences/use-onboarding-preferences-screen';
import { useLocaleStore } from '@/stores/locale';
import { useReaderStore } from '@/stores/reader';
import { useOnboardingStore } from '@/stores/onboarding';
import { capture } from '@/lib/posthog';

jest.mock('@/stores/theme', () => ({ useThemeStore: () => 'light' }));

it('defaults to NTBT in Spanish and previews a different translation without committing it until Continue', async () => {
  useLocaleStore.setState({ locale: 'es' });
  useReaderStore.setState({ translationId: 'BibliaLivre' });
  const { result } = await renderHook(() => useOnboardingTranslationScreen());
  expect(result.current.options[0].id).toBe('NTBT');
  expect(result.current.selected).toBe('NTBT');
  expect(result.current.options.every((item) => item.lang === 'es' && item.tier === 'free')).toBe(true);
  await act(() => result.current.handleSelect('RV1909'));
  expect(result.current.selected).toBe('RV1909');
  expect(useReaderStore.getState().translationId).toBe('BibliaLivre');
  await act(() => result.current.handleContinue());
  expect(useReaderStore.getState().translationId).toBe('RV1909');
});

it('bounds preview sizes and only completes onboarding once on repeated taps', async () => {
  useReaderStore.setState({ fontSize: 'small' });
  useOnboardingStore.setState({ hasCompleted: false });
  const { result } = await renderHook(() => useOnboardingPreferencesScreen());
  await act(() => result.current.handleSelectFontSize(-1));
  expect(result.current.fontSizePt).toBe(16);
  await act(() => result.current.handleSelectFontSize(3));
  await act(() => result.current.handleSelectFontSize(4));
  expect(result.current.fontSizePt).toBe(22);
  await act(() => {
    result.current.handleFinish();
    result.current.handleFinish();
  });
  expect(useOnboardingStore.getState().hasCompleted).toBe(true);
  expect(jest.mocked(capture).mock.calls.filter(([name]) => name === 'onboarding_completed')).toHaveLength(1);
});
