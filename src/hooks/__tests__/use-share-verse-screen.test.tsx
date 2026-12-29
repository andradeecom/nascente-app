import { act, renderHook, waitFor } from '@testing-library/react-native';
import useShareVerseScreen from '@/app/share-verse/use-share-verse-screen';
import { captureRef, releaseCapture } from 'react-native-view-shot';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { getVerses } from '@/services/bible';
import { capture } from '@/lib/posthog';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Expo Router requires tests outside the app directory: https://docs.expo.dev/router/reference/testing/
let mockParams = {
  translationId: 'WEB',
  bookId: '1',
  chapter: '1',
  verseStart: '1',
  verseEnd: '1',
  source: 'verse_of_the_day',
};
jest.mock('expo-router', () => ({
  useLocalSearchParams: () => mockParams,
  useRouter: () => ({ canGoBack: jest.fn(), back: jest.fn(), replace: jest.fn() }),
}));
jest.mock('@/i18n', () => ({ useTranslate: () => (key: string) => key }));
jest.mock('@/lib/posthog', () => ({ capture: jest.fn() }));
jest.mock('@/services/bible', () => ({
  getVerses: jest.fn().mockResolvedValue([{ bookId: 1, chapter: 1, verse: 1, text: 'In the beginning' }]),
  getBookName: jest.fn().mockResolvedValue('Genesis'),
}));
jest.mock('react-native-view-shot', () => ({
  captureRef: jest.fn().mockResolvedValue('file:///tmp/card.png'),
  releaseCapture: jest.fn(),
}));
jest.mock('expo-sharing', () => ({
  isAvailableAsync: jest.fn().mockResolvedValue(true),
  shareAsync: jest.fn().mockResolvedValue(undefined),
}));

it('exposes share only and records preset changes', async () => {
  const { result } = await renderHook(() => useShareVerseScreen());
  expect(result.current).not.toHaveProperty('save');
  await act(() => result.current.choosePreset('sage'));
  expect(result.current.preset).toBe('sage');
  expect(capture).toHaveBeenCalledWith('verse_share_preset_changed', { preset: 'sage' });
});

it('disables sharing while availability is pending and after it resolves false', async () => {
  let resolveAvailability!: (available: boolean) => void;
  jest.mocked(captureRef).mockClear();
  jest.mocked(Sharing.isAvailableAsync).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveAvailability = resolve;
      })
  );
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  expect(result.current.canShare).toBe(false);
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).not.toHaveBeenCalled();
  await act(async () => {
    resolveAvailability(false);
  });
  expect(result.current.canShare).toBe(false);
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).not.toHaveBeenCalled();
});

it('ends loading with an error when the requested verse is missing', async () => {
  jest.mocked(getVerses).mockResolvedValueOnce([]);
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.loadState).toBe('error'));
  expect(result.current.card).toBeNull();
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).not.toHaveBeenCalled();
});

it('keeps a chosen preset when an older stored value arrives later', async () => {
  let resolveRead!: (value: string | null) => void;
  jest.spyOn(AsyncStorage, 'getItem').mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveRead = resolve;
      })
  );
  const { result } = await renderHook(() => useShareVerseScreen());
  await act(() => result.current.choosePreset('night'));
  await act(async () => {
    resolveRead('sage');
  });
  expect(result.current.preset).toBe('night');
});

it('does not capture when the card view is unavailable', async () => {
  jest.mocked(captureRef).mockClear();
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).not.toHaveBeenCalled();
});

it('does not capture if the view unmounts while availability is pending', async () => {
  let resolveAvailability!: (available: boolean) => void;
  jest.mocked(captureRef).mockClear();
  const { result, unmount } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  await waitFor(() => expect(result.current.canShare).toBe(true));
  jest.mocked(Sharing.isAvailableAsync).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        resolveAvailability = resolve;
      })
  );
  let operation!: Promise<void>;
  await act(() => {
    operation = result.current.share();
  });
  await unmount();
  await act(async () => {
    resolveAvailability(true);
    await operation;
  });
  expect(captureRef).not.toHaveBeenCalled();
});

it('hides a previously ready card when route parameters become invalid', async () => {
  const { result, rerender } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  const previous = mockParams;
  mockParams = { ...mockParams, chapter: 'invalid' };
  await rerender({});
  expect(result.current.card).toBeNull();
  expect(result.current.fits).toBe(false);
  expect(result.current.loadState).toBe('error');
  mockParams = previous;
});

it('releases the capture and can retry with the same preset after native delivery fails', async () => {
  jest.mocked(captureRef).mockResolvedValueOnce('/tmp/raw-card.png');
  jest.mocked(Sharing.shareAsync).mockRejectedValueOnce(new Error('native failure'));
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
    result.current.choosePreset('parchment');
  });
  await waitFor(() => expect(result.current.canShare).toBe(true));
  await act(async () => {
    await result.current.share();
  });
  expect(Sharing.shareAsync).toHaveBeenCalledWith('file:///tmp/raw-card.png', expect.anything());
  expect(releaseCapture).toHaveBeenCalledWith('/tmp/raw-card.png');
  expect(result.current.busy).toBe(false);
  expect(result.current.exportError).toBe('verseShare.error');
  expect(result.current.canShare).toBe(true);
  expect(result.current.preset).toBe('parchment');
  await act(async () => {
    await result.current.share();
  });
  expect(result.current.exportError).toBeNull();
  expect(result.current.preset).toBe('parchment');
});

it('captures the ready card, shares a PNG and releases the temporary file', async () => {
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  await waitFor(() => expect(result.current.canShare).toBe(true));
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).toHaveBeenCalledWith(
    expect.anything(),
    expect.objectContaining({ format: 'png', result: 'tmpfile' })
  );
  expect(Sharing.shareAsync).toHaveBeenCalledWith(
    'file:///tmp/card.png',
    expect.objectContaining({ mimeType: 'image/png' })
  );
  expect(releaseCapture).toHaveBeenCalledWith('file:///tmp/card.png');
});

it('disables sharing when the availability check rejects', async () => {
  jest.mocked(Sharing.isAvailableAsync).mockRejectedValueOnce(new Error('unavailable'));
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  expect(result.current.canShare).toBe(false);
});

it('does not enable local-file sharing on web', async () => {
  const os = jest.replaceProperty(Platform, 'OS', 'web');
  try {
    const { result } = await renderHook(() => useShareVerseScreen());
    await waitFor(() => expect(result.current.card).not.toBeNull());
    await act(() => {
      result.current.setFits(true);
      result.current.setLaidOut();
    });
    expect(result.current.canShare).toBe(false);
  } finally {
    os.restore();
  }
});

it('reports unavailable if sharing becomes unavailable at press time', async () => {
  jest.mocked(capture).mockClear();
  jest.mocked(captureRef).mockClear();
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
  });
  await waitFor(() => expect(result.current.canShare).toBe(true));
  jest.mocked(Sharing.isAvailableAsync).mockResolvedValueOnce(false);
  await act(async () => {
    await result.current.share();
  });
  expect(captureRef).not.toHaveBeenCalled();
  expect(capture).toHaveBeenCalledWith('verse_share_failed', { action: 'share', reason: 'unavailable' });
});

it('keeps the selected preset and allows retry after a transient availability error', async () => {
  const { result } = await renderHook(() => useShareVerseScreen());
  await waitFor(() => expect(result.current.card).not.toBeNull());
  Object.defineProperty(result.current.cardRef, 'current', { value: {}, configurable: true });
  await act(() => {
    result.current.setFits(true);
    result.current.setLaidOut();
    result.current.choosePreset('parchment');
  });
  await waitFor(() => expect(result.current.canShare).toBe(true));

  jest.mocked(Sharing.isAvailableAsync).mockRejectedValueOnce(new Error('temporary error'));
  await act(async () => {
    await result.current.share();
  });
  expect(result.current.canShare).toBe(true);
  expect(result.current.exportError).toBe('verseShare.error');
  expect(result.current.preset).toBe('parchment');

  await act(async () => {
    await result.current.share();
  });
  expect(result.current.exportError).toBeNull();
  expect(Sharing.shareAsync).toHaveBeenCalled();
});
