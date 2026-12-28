import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance } from 'react-native';
import { UnistylesRuntime } from 'react-native-unistyles';
import { THEME_OPTIONS, useThemeStore } from '@/stores/theme';

jest.mock('react-native-unistyles', () => ({ UnistylesRuntime: { setTheme: jest.fn() } }));

it.each([
  ['sepia', 'light'],
  ['light', 'light'],
  ['dark', 'dark'],
])('migrates the saved %s appearance to %s before rendering', async (previous, expected) => {
  const native = jest.spyOn(Appearance, 'setColorScheme').mockImplementation(() => {});
  await AsyncStorage.setItem('nascente-theme', JSON.stringify({ version: 0, state: { theme: previous } }));
  await useThemeStore.persist.rehydrate();
  expect(THEME_OPTIONS).toEqual(['light', 'dark']);
  expect(useThemeStore.getState()).toMatchObject({ theme: expected, hasHydrated: true });
  expect(UnistylesRuntime.setTheme).toHaveBeenLastCalledWith(expected);
  expect(native).toHaveBeenLastCalledWith(expected);
});
