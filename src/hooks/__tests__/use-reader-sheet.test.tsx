import { act, renderHook } from '@testing-library/react-native';
import { useReaderSheet } from '@/hooks/use-reader-sheet';

jest.mock('expo-router', () => ({
  useFocusEffect: jest.requireActual('react').useEffect,
}));

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

async function renderSheet() {
  const present = jest.fn();
  const dismiss = jest.fn();
  const afterDismiss = jest.fn();
  const { result, rerender } = await renderHook(
    ({ visible }: { visible: boolean }) => useReaderSheet(visible, afterDismiss),
    {
      initialProps: { visible: false },
    }
  );
  Object.defineProperty(result.current.sheetRef, 'current', { value: { present, dismiss }, configurable: true });
  await rerender({ visible: true });
  return { result, rerender, present, dismiss, afterDismiss };
}

it('cancels a pending presentation when the reader closes it before the next frame', async () => {
  const { rerender, present, dismiss, afterDismiss } = await renderSheet();

  await rerender({ visible: false });
  await act(() => jest.advanceTimersToNextFrame());

  expect(present).not.toHaveBeenCalled();
  expect(dismiss).not.toHaveBeenCalled();
  expect(afterDismiss).toHaveBeenCalledTimes(1);
});

it('waits for the sheet to mount before dismissing an opening sheet', async () => {
  const { result, rerender, present, dismiss } = await renderSheet();

  await act(() => jest.advanceTimersToNextFrame());
  expect(present).toHaveBeenCalledTimes(1);

  await rerender({ visible: false });
  expect(dismiss).not.toHaveBeenCalled();

  await act(() => result.current.onChange(0));
  expect(dismiss).toHaveBeenCalledTimes(1);
});
