import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useIsFocused, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import {
  useVerses,
  useBookName,
  useChapters,
  useIsPro,
  useProGate,
  useMarkPlanDayComplete,
  useChapterHighlights,
  useHighlightActions,
  useChapterBookmarks,
  useBookmarkActions,
  useChapterNotes,
  useNoteActions,
  useSyncOnFocus,
  useAiGenerate,
} from '@/hooks';
import { hapticSelect, hapticConfirm, hapticSuccess, hapticWarning } from '@/lib/haptics';
import { useReaderStore } from '@/stores/reader';
import { useAuthStore } from '@/stores/auth';
import type { StudyGateSource } from '@/types/analytics';
import { usePlanReadingStore } from '@/stores/plan-reading';
import { computeStreak, useReadingProgressStore } from '@/stores/reading-progress';
import { useTranslate } from '@/i18n';
import { getMaxChapter } from '@/services/bible';
import { useLocaleStore } from '@/stores/locale';
import { maybeRequestReview } from '@/lib/review-prompt';
import { capture } from '@/lib/posthog';
import { normalizeShareSelection } from '@/lib/verse-share';
import { TRANSLATIONS, type TranslationId } from '@/types/bible';
import type { HighlightColor } from '@/types/study';
import type { AiGenerateError } from '@/types/ai';
import {
  buildPassageText,
  formatRangeReference,
  normalizeRange,
  rangeVerses,
  type VerseRange,
} from '@/lib/verse-range';

const LAST_BOOK_ID = 66;
const STREAK_MILESTONES = [3, 7, 14, 30, 100];

export default function useReaderScreen() {
  const { translationId, bookId, chapter, setTranslation, setPosition, setChapter } = useReaderStore();
  const router = useRouter();
  const translate = useTranslate();
  const isFocused = useIsFocused();

  useSyncOnFocus();

  const session = usePlanReadingStore((s) => s.session);
  const clearSession = usePlanReadingStore((s) => s.clearSession);
  const markComplete = useMarkPlanDayComplete();
  const markChapterRead = useReadingProgressStore((s) => s.markChapterRead);
  const readDays = useReadingProgressStore((s) => s.readDays);

  const isPro = useIsPro();
  const userId = useAuthStore((s) => (s.isAuthenticated ? s.user?.id : undefined));
  const isAuthenticated = !!userId;
  const openAccount = useCallback(
    (source: StudyGateSource) => {
      capture('study_account_gate_hit', { source });
      router.push('/register');
    },
    [router]
  );
  const { openPro } = useProGate();
  const accessRef = useRef<{
    isPro: boolean;
    isAuthenticated: boolean;
    userId: string | undefined;
    openPro: typeof openPro;
    openAccount: typeof openAccount;
  } | null>(null);
  useLayoutEffect(() => {
    accessRef.current = { isPro, isAuthenticated, userId, openPro, openAccount };
    return () => {
      accessRef.current = null;
    };
  }, [isPro, isAuthenticated, userId, openPro, openAccount]);
  const chapterHighlights = useChapterHighlights(bookId, chapter);
  const { setHighlightRange, removeHighlightRange } = useHighlightActions(translationId);
  const chapterBookmarks = useChapterBookmarks(bookId, chapter);
  const { toggleBookmarkRange } = useBookmarkActions(translationId);
  const chapterNotes = useChapterNotes(bookId, chapter);
  const { setNote, removeNote } = useNoteActions(translationId);
  const [selection, setSelection] = useState<VerseRange | null>(null);
  const [dragSelection, setDragSelection] = useState<VerseRange | null>(null);
  const dragRef = useRef<{ key: string; anchor: number; range: VerseRange } | null>(null);
  const [noteRange, setNoteRange] = useState<VerseRange | null>(null);

  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const [explainRange, setExplainRange] = useState<VerseRange | null>(null);
  const [explainMode, setExplainMode] = useState<'explain' | 'explain_simple'>('explain_simple');
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [prayerRange, setPrayerRange] = useState<VerseRange | null>(null);

  const [planComplete, setPlanComplete] = useState<{ finished: boolean } | null>(null);

  const [bookPickerVisible, setBookPickerVisible] = useState(false);
  const [translationPickerVisible, setTranslationPickerVisible] = useState(false);

  const { data: verses, isLoading } = useVerses(translationId, bookId, chapter);
  const { data: chapters } = useChapters(translationId, bookId);
  const lastChapter = chapters?.at(-1)?.chapter;
  const canGoPrev = chapter > 1 || bookId > 1;
  const canGoNext = lastChapter != null && (chapter < lastChapter || bookId < LAST_BOOK_ID);
  const { data: bookName } = useBookName(translationId, bookId);

  const explainPassageText = useMemo(() => buildPassageText(verses, explainRange), [verses, explainRange]);

  const chapterPassageText = useMemo(() => {
    if (!verses) return '';
    return verses.map((v) => `${v.verse}. ${v.text}`).join(' ');
  }, [verses]);

  const prayerPassageText = useMemo(() => buildPassageText(verses, prayerRange), [verses, prayerRange]);

  const explainQuery = useAiGenerate({
    translationId,
    bookId,
    chapter,
    verseStart: explainRange?.start ?? 0,
    verseEnd: explainRange?.end ?? 0,
    promptType: explainMode,
    passageText: explainPassageText,
    locale: locale as 'en' | 'es' | 'pt',
    reference: bookName && explainRange ? formatRangeReference(bookName, chapter, explainRange) : undefined,
    enabled: explainRange != null && isPro,
  });

  const summaryQuery = useAiGenerate({
    translationId,
    bookId,
    chapter,
    verseStart: 0,
    verseEnd: 0,
    promptType: 'chapter_summary',
    passageText: chapterPassageText,
    locale: locale as 'en' | 'es' | 'pt',
    reference: bookName ? `${bookName} ${chapter}` : undefined,
    enabled: summaryVisible && isPro,
  });

  const prayerQuery = useAiGenerate({
    translationId,
    bookId,
    chapter,
    verseStart: prayerRange?.start ?? 0,
    verseEnd: prayerRange?.end ?? 0,
    promptType: 'prayer_prompt',
    passageText: prayerPassageText,
    locale: locale as 'en' | 'es' | 'pt',
    reference: bookName && prayerRange ? formatRangeReference(bookName, chapter, prayerRange) : undefined,
    enabled: prayerRange != null && isPro,
  });

  useEffect(() => {
    if (!isFocused || isLoading || !verses?.length) return;
    markChapterRead(bookId, chapter);
    capture('chapter_read', { book_id: bookId, chapter, translation_id: translationId });
  }, [isFocused, isLoading, verses, bookId, chapter, translationId, markChapterRead]);

  useEffect(() => {
    if (!isPro && computeStreak(readDays) === 3) void maybeRequestReview();
  }, [isPro, readDays]);

  useEffect(() => {
    const streak = computeStreak(readDays);
    if (STREAK_MILESTONES.includes(streak)) capture('reading_streak_reached', { days: streak });
  }, [readDays]);

  const isPlanDayEnd = isPro && session !== null && session.bookId === bookId && session.lastChapter === chapter;

  const handleFinishPlanDay = useCallback(() => {
    if (!accessRef.current?.isPro) return;
    if (!session || markComplete.isPending) return;
    markComplete.mutate(
      {
        userPlanId: session.userPlanId,
        planId: session.planId,
        day: session.day,
        totalDays: session.totalDays,
        source: 'reader',
      },
      {
        onSuccess: ({ finished }) => {
          hapticSuccess();
          setPlanComplete({ finished });
        },
        onError: () => {
          Toast.show({ type: 'error', text1: translate('plans.loadError') });
        },
      }
    );
  }, [session, markComplete, translate]);

  const handlePlanCompleteContinue = useCallback(() => {
    if (planComplete?.finished) void maybeRequestReview();
    setPlanComplete(null);
    clearSession();
    if (router.canGoBack()) router.back();
  }, [planComplete, clearSession, router]);

  const contentKey = `${userId ?? 'guest'}:${translationId}:${bookId}:${chapter}`;
  const [selectionKey, setSelectionKey] = useState(contentKey);
  if (selectionKey !== contentKey) {
    setSelectionKey(contentKey);
    setSelection(null);
    setDragSelection(null);
    setExplainRange(null);
    setPrayerRange(null);
    setSummaryVisible(false);
    setNoteRange(null);
  }

  const handleVersePress = (verse: number) => {
    hapticSelect();
    setSelection({ start: verse, end: verse });
  };

  const handleDragSelectStart = useCallback(
    (verse: number) => {
      const range = { start: verse, end: verse };
      dragRef.current = { key: contentKey, anchor: verse, range };
      hapticSelect();
      setSelection(null);
      setDragSelection(range);
    },
    [contentKey]
  );

  const handleDragSelectUpdate = useCallback(
    (verse: number) => {
      const drag = dragRef.current;
      if (drag == null || drag.key !== contentKey) return;
      const next = normalizeRange(drag.anchor, verse);
      if (next.start === drag.range.start && next.end === drag.range.end) return;
      drag.range = next;
      hapticSelect();
      setDragSelection(next);
    },
    [contentKey]
  );

  const handleDragSelectEnd = useCallback(() => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragSelection(null);
    if (drag != null && drag.key === contentKey) setSelection(drag.range);
  }, [contentKey]);

  const handlePickColor = useCallback(
    (color: HighlightColor) => {
      const access = accessRef.current;
      if (!access) return;
      if (selection == null) return;
      if (access.isAuthenticated && access.userId !== userId) return;
      if (!access.isAuthenticated) {
        setSelection(null);
        access.openAccount('reader_verse_highlight');
        return;
      }
      hapticConfirm();
      const verses = rangeVerses(selection);
      setHighlightRange(bookId, chapter, verses, color);
      capture('highlight_created', { color, book_id: bookId, chapter, verse_count: verses.length });
      setSelection(null);
    },
    [selection, bookId, chapter, setHighlightRange, userId]
  );

  const handleRemoveHighlight = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (access.isAuthenticated && access.userId !== userId) return;
    if (!access.isAuthenticated) {
      setSelection(null);
      access.openAccount('reader_verse_highlight');
      return;
    }
    const verses = rangeVerses(selection);
    removeHighlightRange(bookId, chapter, verses);
    capture('highlight_removed', { book_id: bookId, chapter, verse_count: verses.length });
    setSelection(null);
  }, [selection, bookId, chapter, removeHighlightRange, userId]);

  const handleToggleBookmark = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (access.isAuthenticated && access.userId !== userId) return;
    if (!access.isAuthenticated) {
      setSelection(null);
      access.openAccount('reader_verse_bookmark');
      return;
    }
    hapticConfirm();
    const verses = rangeVerses(selection);
    const enabled = toggleBookmarkRange(bookId, chapter, verses);
    capture('bookmark_toggled', {
      enabled: enabled ?? false,
      book_id: bookId,
      chapter,
      verse_count: verses.length,
    });
  }, [selection, bookId, chapter, toggleBookmarkRange, userId]);

  const closeVerseSheet = useCallback(() => setSelection(null), []);

  const handleOpenNote = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (access.isAuthenticated && access.userId !== userId) return;
    if (!access.isAuthenticated) {
      setSelection(null);
      access.openAccount('reader_verse_note');
      return;
    }
    setNoteRange(selection);
    setSelection(null);
  }, [selection, userId]);

  const closeNoteEditor = useCallback(() => setNoteRange(null), []);

  const handleSaveNote = useCallback(
    (body: string) => {
      const access = accessRef.current;
      if (!access?.isAuthenticated || access.userId !== userId) return;
      if (noteRange == null) return;
      hapticConfirm();
      const verseEnd = noteRange.end > noteRange.start ? noteRange.end : null;
      setNote(bookId, chapter, noteRange.start, body, verseEnd);
      capture('note_saved', {
        book_id: bookId,
        chapter,
        body_length: body.length,
        verse_count: noteRange.end - noteRange.start + 1,
      });
      setNoteRange(null);
    },
    [noteRange, bookId, chapter, setNote, userId]
  );

  const handleDeleteNote = useCallback(() => {
    const access = accessRef.current;
    if (!access?.isAuthenticated || access.userId !== userId) return;
    if (noteRange == null) return;
    hapticWarning();
    removeNote(bookId, chapter, noteRange.start);
    capture('note_deleted', {
      book_id: bookId,
      chapter,
      verse_count: noteRange.end - noteRange.start + 1,
    });
    setNoteRange(null);
  }, [noteRange, bookId, chapter, removeNote, userId]);

  const handleOpenExplain = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (!access.isPro) {
      setSelection(null);
      access.openPro('reader_verse_explain');
      return;
    }
    setExplainRange(selection);
    setExplainMode('explain_simple');
    setSelection(null);
  }, [selection]);

  const handleToggleExplainMode = (mode: 'explain' | 'explain_simple') => {
    if (!accessRef.current?.isPro) return;
    setExplainMode(mode);
  };

  const closeExplainSheet = useCallback(() => setExplainRange(null), []);

  const handleOpenPray = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (!access.isPro) {
      setSelection(null);
      access.openPro('reader_verse_prayer');
      return;
    }
    setPrayerRange(selection);
    setSelection(null);
  }, [selection]);

  const closePrayerSheet = useCallback(() => setPrayerRange(null), []);

  const handleOpenSummary = () => {
    const access = accessRef.current;
    if (!access) return;
    if (!access.isPro) {
      access.openPro('chapter_summary');
      return;
    }
    setSummaryVisible(true);
  };

  const closeSummarySheet = useCallback(() => setSummaryVisible(false), []);

  const handleBookChapterSelect = useCallback(
    (newBookId: number, newChapter: number) => {
      clearSession();
      setPosition(newBookId, newChapter);
      setBookPickerVisible(false);
    },
    [setPosition, clearSession]
  );

  const handleTranslationSelect = useCallback(
    (id: TranslationId) => {
      capture('translation_changed', {
        from: translationId,
        to: id,
        tier: TRANSLATIONS[id]?.tier ?? 'free',
      });
      setTranslation(id, { keepPosition: true });
      setTranslationPickerVisible(false);
    },
    [setTranslation, translationId]
  );

  const handleTranslationUpsell = useCallback(() => {
    setTranslationPickerVisible(false);
    openPro('translation_picker');
  }, [openPro]);

  const handlePrevChapter = useCallback(async () => {
    if (chapter > 1) {
      setChapter(chapter - 1);
    } else if (bookId > 1) {
      try {
        const previousLastChapter = await getMaxChapter(translationId, bookId - 1);
        const current = useReaderStore.getState();
        if (current.translationId === translationId && current.bookId === bookId && current.chapter === chapter) {
          setPosition(bookId - 1, previousLastChapter);
        }
      } catch {
        Toast.show({ type: 'error', text1: translate('reader.chapterLoadError') });
      }
    }
  }, [chapter, bookId, translationId, setChapter, setPosition, translate]);

  const handleNextChapter = useCallback(() => {
    if (lastChapter == null) return;
    if (chapter < lastChapter) {
      setChapter(chapter + 1);
    } else if (bookId < LAST_BOOK_ID) {
      setPosition(bookId + 1, 1);
    }
  }, [chapter, bookId, lastChapter, setChapter, setPosition]);

  const selectionColors = selection != null ? rangeVerses(selection).map((v) => chapterHighlights[v] ?? null) : [];
  const selectionHasHighlight = selectionColors.some((c) => c != null);
  const selectionColor =
    selectionColors.length > 0 && selectionColors.every((c) => c != null && c === selectionColors[0])
      ? selectionColors[0]
      : null;
  const selectionAllBookmarked = selection != null && rangeVerses(selection).every((v) => chapterBookmarks.has(v));
  const selectionNote = selection != null ? (chapterNotes[selection.start] ?? null) : null;
  const noteForEditor = noteRange != null ? (chapterNotes[noteRange.start] ?? null) : null;
  const shareRange = selection && normalizeShareSelection(selection.start, selection.end);
  const canShare =
    !!shareRange &&
    !!verses &&
    rangeVerses(shareRange).every(
      (number) =>
        verses.filter((verse) => verse.bookId === bookId && verse.chapter === chapter && verse.verse === number)
          .length === 1
    );
  const handleShare = () => {
    if (!canShare || !shareRange) return;
    setSelection(null);
    router.push({
      pathname: '/share-verse',
      params: {
        translationId,
        bookId: String(bookId),
        chapter: String(chapter),
        verseStart: String(shareRange.start),
        verseEnd: String(shareRange.end),
        source: 'reader',
      },
    });
  };

  return {
    translationId,
    bookId,
    chapter,
    verses,
    isLoading,
    isPro,
    isAuthenticated,
    bookName,
    bookPickerVisible,
    translationPickerVisible,
    setBookPickerVisible,
    setTranslationPickerVisible,
    handleBookChapterSelect,
    handleTranslationSelect,
    handleTranslationUpsell,
    canGoPrev,
    canGoNext,
    handlePrevChapter,
    handleNextChapter,
    isPlanDayEnd,
    isFinishingPlanDay: markComplete.isPending,
    handleFinishPlanDay,
    planComplete,
    handlePlanCompleteContinue,
    selection,
    canShare,
    handleShare,
    dragSelection,
    selectionReference: selection != null ? formatRangeReference(bookName ?? '', chapter, selection) : '',
    handleVersePress,
    handleDragSelectStart,
    handleDragSelectUpdate,
    handleDragSelectEnd,
    closeVerseSheet,
    chapterHighlights,
    selectionColor,
    selectionHasHighlight,
    handlePickColor,
    handleRemoveHighlight,
    chapterBookmarks,
    selectionAllBookmarked,
    handleToggleBookmark,
    selectionHasNote: selectionNote != null,
    handleOpenNote,
    noteEditorVisible: isAuthenticated && noteRange != null,
    noteEditorReference: noteRange != null ? formatRangeReference(bookName ?? '', chapter, noteRange) : '',
    noteEditorBody: noteForEditor?.body ?? '',
    noteEditorHasExisting: noteForEditor != null,
    handleSaveNote,
    handleDeleteNote,
    closeNoteEditor,
    explainVisible: isPro && explainRange != null,
    explainReference: explainRange != null ? formatRangeReference(bookName ?? '', chapter, explainRange) : '',
    explainMode,
    explainContent: explainQuery.data?.content ?? null,
    explainLoading: explainQuery.isFetching,
    explainError: explainQuery.error as AiGenerateError | null,
    handleOpenExplain,
    handleToggleExplainMode,
    closeExplainSheet,
    retryExplain: () => {
      if (accessRef.current?.isPro) void explainQuery.refetch();
    },
    summaryVisible: isPro && summaryVisible,
    summaryContent: summaryQuery.data?.content ?? null,
    summaryLoading: summaryQuery.isFetching,
    summaryError: summaryQuery.error as AiGenerateError | null,
    handleOpenSummary,
    closeSummarySheet,
    retrySummary: () => {
      if (accessRef.current?.isPro) void summaryQuery.refetch();
    },
    prayerVisible: isPro && prayerRange != null,
    prayerReference: prayerRange != null ? formatRangeReference(bookName ?? '', chapter, prayerRange) : '',
    prayerContent: prayerQuery.data?.content ?? null,
    prayerLoading: prayerQuery.isFetching,
    prayerError: prayerQuery.error as AiGenerateError | null,
    handleOpenPray,
    closePrayerSheet,
    retryPrayer: () => {
      if (accessRef.current?.isPro) void prayerQuery.refetch();
    },
  };
}
