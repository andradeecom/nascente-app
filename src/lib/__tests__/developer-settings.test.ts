const mockCheck = jest.fn();
jest.mock('@hot-updater/react-native', () => ({
  HotUpdater: { init: () => ({ checkForUpdate: mockCheck, getBundleId: () => 'active' }) },
  insights: () => ({}),
}));

it('reports manual check results and shares concurrent downloads', async () => {
  Object.assign(globalThis, { __DEV__: false });
  process.env.EXPO_PUBLIC_HOT_UPDATER_BASE_URL = 'https://example.test';
  process.env.EXPO_PUBLIC_HOT_UPDATER_API_KEY = 'fixture';
  const { checkForAppUpdate } = jest.requireActual<typeof import('../hot-updater')>('../hot-updater');
  mockCheck.mockResolvedValueOnce(null);
  expect(await checkForAppUpdate()).toBe('current');
  const updateBundle = jest.fn().mockResolvedValue(true);
  mockCheck.mockResolvedValueOnce({ updateBundle, shouldForceUpdate: false });
  expect(await Promise.all([checkForAppUpdate(), checkForAppUpdate()])).toEqual(['staged', 'staged']);
  expect(updateBundle).toHaveBeenCalledTimes(1);
  mockCheck.mockResolvedValueOnce({ updateBundle: async () => false });
  expect(await checkForAppUpdate()).toBe('failed');
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => {});
  mockCheck.mockImplementationOnce(({ onError }) => {
    onError?.(new Error('offline'));
    return null;
  });
  expect(await checkForAppUpdate()).toBe('failed');
  warning.mockRestore();
  Object.assign(globalThis, { __DEV__: true });
  expect(await checkForAppUpdate()).toBe('development');
});
