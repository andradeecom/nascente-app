import { act, renderHook } from '@testing-library/react-native';
import useReaderScreen from '@/app/(tabs)/reader/use-reader-screen';

// Expo Router requires tests outside the app directory: https://docs.expo.dev/router/reference/testing/
const mockOpenPro = jest.fn();
const mockSetHighlight = jest.fn();
const mockCapture = jest.fn();
const mockNoop = jest.fn();
const mockPush = jest.fn();
const mockSetNote = jest.fn();
const mockRemoveNote = jest.fn();
const mockRefetch = jest.fn();
let mockGate = mockOpenPro;
let mockIsPro = false;
let mockAuthenticated = true;
let mockUserId = 'user';
let mockPosition = { bookId: 1, chapter: 1 };
const mockVerses = [1, 2, 3, 4].map((verse) => ({ id: verse, bookId: 1, chapter: 1, verse, text: 'text' }));

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }), useIsFocused: () => false }));
jest.mock('@react-native-async-storage/async-storage', () => ({}));
jest.mock('@/hooks', () => ({
  useVerses: () => ({ data: mockVerses, isLoading: false }),
  useBookName: () => ({ data: 'Genesis' }),
  useChapters: () => ({ data: [{ chapter: 1 }, { chapter: 2 }] }),
  useIsPro: () => mockIsPro,
  useProGate: () => ({ openPro: mockGate }),
  useMarkPlanDayComplete: () => ({ isPending: false }),
  useChapterHighlights: () => ({}),
  useHighlightActions: () => ({ setHighlightRange: mockSetHighlight, removeHighlightRange: mockNoop }),
  useChapterBookmarks: () => new Set(),
  useBookmarkActions: () => ({ toggleBookmarkRange: mockNoop }),
  useChapterNotes: () => ({}),
  useNoteActions: () => ({ setNote: mockSetNote, removeNote: mockRemoveNote }),
  useSyncOnFocus: () => mockNoop(),
  useAiGenerate: () => ({ refetch: mockRefetch }),
}));
jest.mock('@/lib/haptics', () => ({
  hapticSelect: jest.fn(),
  hapticConfirm: jest.fn(),
  hapticSuccess: jest.fn(),
  hapticWarning: jest.fn(),
}));
jest.mock('@/stores/auth', () => ({
  useAuthStore: (selector: (s: object) => unknown) =>
    selector({ isAuthenticated: mockAuthenticated, user: mockAuthenticated ? { id: mockUserId } : null }),
}));
jest.mock('@/stores/reader', () => ({ useReaderStore: () => ({ translationId: 'WEB', ...mockPosition }) }));
jest.mock('@/stores/plan-reading', () => ({
  usePlanReadingStore: (selector: (s: object) => unknown) => selector({ session: null, clearSession: mockNoop }),
}));
jest.mock('@/stores/reading-progress', () => ({
  computeStreak: () => 0,
  useReadingProgressStore: (selector: (s: object) => unknown) => selector({ markChapterRead: mockNoop, readDays: [] }),
}));
jest.mock('@/i18n', () => ({ useTranslate: () => mockNoop }));
jest.mock('@/services/bible', () => ({ getMaxChapter: mockNoop }));
jest.mock('@/stores/locale', () => ({ useLocaleStore: () => 'en' }));
jest.mock('@/lib/review-prompt', () => ({ maybeRequestReview: mockNoop }));
jest.mock('@/lib/posthog', () => ({ capture: (...args: unknown[]) => mockCapture(...args) }));

test('guest highlight opens account flow without mutation', async () => {
  mockAuthenticated = false;
  mockSetHighlight.mockClear();
  mockPush.mockClear();
  const { result } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handlePickColor('yellow'));
  expect(result.current.selection).toBeNull();
  expect(mockPush).toHaveBeenCalledWith('/register');
  expect(mockCapture).toHaveBeenCalledWith('study_account_gate_hit', { source: 'reader_verse_highlight' });
  expect(mockSetHighlight).not.toHaveBeenCalled();
  mockAuthenticated = true;
});

test('free account can highlight and AI remains Pro', async () => {
  mockIsPro = false;
  mockSetHighlight.mockClear();
  mockOpenPro.mockClear();
  const { result } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handlePickColor('yellow'));
  expect(mockSetHighlight).toHaveBeenCalledWith(1, 1, [1], 'yellow');
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handleOpenExplain());
  expect(mockOpenPro).toHaveBeenCalledWith('reader_verse_explain');
});

test('shares a drag range and rejects a range of four', async () => {
  const { result } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleDragSelectStart(1));
  await act(() => result.current.handleDragSelectUpdate(3));
  await act(() => result.current.handleDragSelectEnd());
  expect(result.current.selection).toEqual({ start: 1, end: 3 });
  await act(() => result.current.handleShare());
  expect(mockPush).toHaveBeenCalledWith({
    pathname: '/share-verse',
    params: { translationId: 'WEB', bookId: '1', chapter: '1', verseStart: '1', verseEnd: '3', source: 'reader' },
  });
  mockPush.mockClear();
  await act(() => result.current.handleDragSelectStart(1));
  await act(() => result.current.handleDragSelectUpdate(4));
  await act(() => result.current.handleDragSelectEnd());
  await act(() => result.current.handleShare());
  expect(mockPush).not.toHaveBeenCalled();
});

test('Pro highlight still mutates', async () => {
  mockIsPro = true;
  const { result } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handlePickColor('yellow'));
  expect(mockSetHighlight).toHaveBeenCalledWith(1, 1, [1], 'yellow');
  mockIsPro = false;
});

test('sign-out prevents retained annotation callbacks from writing', async () => {
  mockAuthenticated = true;
  mockSetHighlight.mockClear();
  mockPush.mockClear();
  const { result, rerender } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleVersePress(1));
  const retained = result.current.handlePickColor;
  mockAuthenticated = false;
  await rerender({});
  await act(() => retained('yellow'));
  expect(mockSetHighlight).not.toHaveBeenCalled();
  expect(mockPush).toHaveBeenCalledWith('/register');
  mockAuthenticated = true;
});

test('retained note callbacks cannot write after switching accounts', async () => {
  mockSetNote.mockClear();
  const { result, rerender } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handleOpenNote());
  const save = result.current.handleSaveNote;
  mockUserId = 'other';
  await rerender({});
  await act(() => save('private note'));
  expect(mockSetNote).not.toHaveBeenCalled();
  expect(result.current.noteEditorVisible).toBe(false);
  mockUserId = 'user';
});

test('note stays available after Pro expires while AI closes', async () => {
  mockIsPro = true;
  const { result, rerender } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleOpenSummary());
  await act(() => result.current.handleVersePress(1));
  await act(() => result.current.handleOpenNote());
  mockIsPro = false;
  await rerender({});
  expect(result.current.summaryVisible).toBe(false);
  expect(result.current.noteEditorVisible).toBe(true);
  await act(() => result.current.handleSaveNote('note'));
  expect(mockSetNote).toHaveBeenCalled();
});

test('keeps the original drag anchor when reversing an upward selection', async () => {
  const { result } = await renderHook(() => useReaderScreen());
  await act(() => result.current.handleDragSelectStart(3));
  await act(() => result.current.handleDragSelectUpdate(1));
  expect(result.current.dragSelection).toEqual({ start: 1, end: 3 });
  await act(() => result.current.handleDragSelectUpdate(4));
  await act(() => result.current.handleDragSelectEnd());
  expect(result.current.selection).toEqual({ start: 3, end: 4 });
});

test.each([
  { bookId: 1, chapter: 1, canGoPrev: false, canGoNext: true },
  { bookId: 66, chapter: 2, canGoPrev: true, canGoNext: false },
])('disables the unavailable chapter move in book $bookId', async ({ bookId, chapter, canGoPrev, canGoNext }) => {
  mockPosition = { bookId, chapter };
  try {
    const { result } = await renderHook(() => useReaderScreen());
    expect(result.current.canGoPrev).toBe(canGoPrev);
    expect(result.current.canGoNext).toBe(canGoNext);
  } finally {
    mockPosition = { bookId: 1, chapter: 1 };
  }
});

test('opens each verse explanation in simple mode before offering the detailed mode', async () => {
  mockIsPro = true;
  try {
    const { result } = await renderHook(() => useReaderScreen());
    await act(() => result.current.handleVersePress(1));
    await act(() => result.current.handleOpenExplain());
    expect(result.current.explainMode).toBe('explain_simple');
    await act(() => result.current.handleToggleExplainMode('explain'));
    expect(result.current.explainMode).toBe('explain');
    await act(() => result.current.closeExplainSheet());
    await act(() => result.current.handleVersePress(2));
    await act(() => result.current.handleOpenExplain());
    expect(result.current.explainMode).toBe('explain_simple');
  } finally {
    mockIsPro = false;
  }
});
