import { act, renderHook } from '@testing-library/react-native';
import { useVerseJumpTarget } from '@/hooks/use-verse-jump';
import { requestVerseJump } from '@/stores/verse-jump';

it('locates the daily verse by number and allows a second jump to the same chapter', async () => {
  jest.useFakeTimers();
  try {
    const target = { bookId: 43, chapter: 3, verse: 16 };
    const verses = [1, 3, 16].map((verse) => ({ ...target, id: verse, verse, text: '' }));
    requestVerseJump(target);
    const { result } = await renderHook(() => useVerseJumpTarget(43, 3, verses));
    expect(result.current.initialScrollIndex).toBe(2);
    expect(result.current.range).toEqual({ start: 16, end: 16 });
    const first = result.current.revision;
    await act(() => {
      jest.advanceTimersByTime(2500);
    });
    expect(result.current.range).toBeNull();
    await act(() => requestVerseJump(target));
    expect(result.current.revision).toBeGreaterThan(first);
    expect(result.current.initialScrollIndex).toBe(2);
  } finally {
    jest.useRealTimers();
  }
});
