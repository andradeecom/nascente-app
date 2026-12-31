import { act, renderHook } from '@testing-library/react-native';
import { useDeveloperSettings, useQAControls } from '../use-developer-settings';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { hotUpdater, pendingUpdateCheck } from '@/lib/hot-updater';

it('opens on seven consecutive taps and starts over after a pause or closing', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(2000);
  try {
    const { result } = await renderHook(() => useDeveloperSettings());
    const tap = async (count: number) =>
      act(async () => {
        for (let i = 0; i < count; i++) result.current.tapVersion();
      });
    await tap(6);
    expect(result.current.visible).toBe(false);
    now.mockReturnValue(5000);
    await tap(6);
    expect(result.current.visible).toBe(false);
    await tap(1);
    expect(result.current.visible).toBe(true);
    await act(async () => result.current.close());
    await tap(1);
    expect(result.current.visible).toBe(false);
  } finally {
    now.mockRestore();
  }
});

jest.mock('@/lib/hot-updater', () => ({
  pendingUpdateCheck: jest.fn(),
  hotUpdater: {
    getCohort: jest.fn(),
    setCohort: jest.fn(),
    getInstallId: () => 'install-a',
    getBundleId: () => 'active-bundle',
  },
}));
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'sha256' },
  digestStringAsync: async () => 'a'.repeat(64),
}));

it('enrolls this installation only and restores its cohort after reopening', async () => {
  let cohort = '482';
  jest.mocked(hotUpdater!.getCohort).mockImplementation(() => cohort);
  jest.mocked(hotUpdater!.setCohort).mockImplementation((next) => {
    cohort = next;
  });
  const first = await renderHook(() => useQAControls());
  await act(async () => first.result.current.setQA(true));
  expect(cohort).toMatch(/^qa-[a-f0-9]{16,}$/);
  expect(first.result.current.qa).toBe(true);
  await first.unmount();
  const second = await renderHook(() => useQAControls());
  expect(second.result.current.qa).toBe(true);
  await act(async () => second.result.current.setQA(false));
  expect(cohort).toBe('482');
  expect(second.result.current.qa).toBe(false);
  jest.mocked(AsyncStorage.setItem).mockRejectedValueOnce(new Error('disk full'));
  await act(async () => second.result.current.setQA(true));
  expect(cohort).toBe('482');
  expect(second.result.current.status).toBe('cohortError');
});

it('waits for the startup check before changing cohort', async () => {
  let finish!: () => void;
  const startup = new Promise<'current'>((resolve) => {
    finish = () => resolve('current');
  });
  jest.mocked(pendingUpdateCheck).mockReturnValueOnce(startup);
  jest.mocked(hotUpdater!.getCohort).mockReturnValue('100');
  const { result } = await renderHook(() => useQAControls());
  await act(async () => {
    const change = result.current.setQA(true);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(hotUpdater!.setCohort).not.toHaveBeenCalled();
    finish();
    await change;
  });
  expect(hotUpdater!.setCohort).toHaveBeenCalledTimes(1);
});

it.each([
  ['', 'https://api.nascente.app'],
  ['https://api.nascente.app/', 'https://api.nascente.app'],
])('shows the active backend for API URL "%s"', async (url, expected) => {
  const previous = process.env.EXPO_PUBLIC_API_URL;
  try {
    process.env.EXPO_PUBLIC_API_URL = url;
    const { result } = await renderHook(() => useQAControls());
    expect(result.current.backend).toBe(expected);
  } finally {
    if (previous === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = previous;
  }
});
