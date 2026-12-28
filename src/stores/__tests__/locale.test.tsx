import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLocaleStore } from '@/stores/locale';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'es', languageTag: 'es-ES' }] }));
jest.mock('@/lib/supabase', () => ({ supabase: { auth: { getSession: jest.fn() } } }));

beforeEach(() => AsyncStorage.clear());

it.each([
  [false, 'es'],
  [true, 'pt'],
])('with onboarding completed=%s and no saved language starts in %s', async (hasCompleted, expected) => {
  useLocaleStore.setState(useLocaleStore.getInitialState(), true);
  await AsyncStorage.clear();
  await AsyncStorage.setItem('nascente-onboarding', JSON.stringify({ state: { hasCompleted } }));
  await useLocaleStore.persist.rehydrate();
  expect(useLocaleStore.getState().locale).toBe(expected);
});
