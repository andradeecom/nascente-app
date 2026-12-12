import { type ComponentRef, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { type View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTourPersistence } from '@wrack/react-native-tour-guide';
import { useVerses, useBookName } from '@/hooks/use-bible';
import { hapticSelect, hapticConfirm, hapticSuccess, hapticWarning } from '@/lib/haptics';
import { useReaderStore } from '@/stores/reader';
import { usePlanReadingStore } from '@/stores/plan-reading';
import { computeStreak, useReadingProgressStore } from '@/stores/reading-progress';
import { useIsPro, useProGate } from '@/hooks/use-profile';
import { useMarkPlanDayComplete } from '@/hooks/use-reading-plans';
import { useChapterHighlights, useHighlightActions } from '@/hooks/use-highlights';
import { useChapterBookmarks, useBookmarkActions } from '@/hooks/use-bookmarks';
import { useChapterNotes, useNoteActions } from '@/hooks/use-notes';
import { useSyncOnFocus } from '@/hooks/use-sync';
import { useTranslate } from '@/i18n';
import { getMaxChapter } from '@/services/bible';
import { useLocaleStore } from '@/stores/locale';
import { useAiGenerate } from '@/hooks/use-ai-generate';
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
  const { openPro } = useProGate();
  const accessRef = useRef<{ isPro: boolean; openPro: typeof openPro } | null>(null);
  useLayoutEffect(() => {
    accessRef.current = { isPro, openPro };
    return () => {
      accessRef.current = null;
    };
  }, [isPro, openPro]);
  const chapterHighlights = useChapterHighlights(bookId, chapter);
  const { setHighlightRange, removeHighlightRange } = useHighlightActions(translationId);
  const chapterBookmarks = useChapterBookmarks(bookId, chapter);
  const { toggleBookmarkRange } = useBookmarkActions(translationId);
  const chapterNotes = useChapterNotes(bookId, chapter);
  const { setNote, removeNote } = useNoteActions(translationId);
  const [selection, setSelection] = useState<VerseRange | null>(null);
  const [dragSelection, setDragSelection] = useState<VerseRange | null>(null);
  const dragRef = useRef<{ key: string; range: VerseRange } | null>(null);
  const [noteRange, setNoteRange] = useState<VerseRange | null>(null);

  const explainTargetRef = useRef<ComponentRef<typeof View>>(null);
  const prayerTargetRef = useRef<ComponentRef<typeof View>>(null);
  const summaryTargetRef = useRef<ComponentRef<typeof View>>(null);
  const { startTour: startAiTour } = useTourPersistence(AsyncStorage);

  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const [explainRange, setExplainRange] = useState<VerseRange | null>(null);
  const [explainMode, setExplainMode] = useState<'explain' | 'explain_simple'>('explain');
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [prayerRange, setPrayerRange] = useState<VerseRange | null>(null);

  const [planComplete, setPlanComplete] = useState<{ finished: boolean } | null>(null);

  const [bookPickerVisible, setBookPickerVisible] = useState(false);
  const [translationPickerVisible, setTranslationPickerVisible] = useState(false);

  const { data: verses, isLoading } = useVerses(translationId, bookId, chapter);
  const { data: bookName } = useBookName(translationId, bookId);

  useEffect(() => {
    if (!isFocused || !isPro || isLoading || !verses?.length) return;
    startAiTour(
      [
        {
          id: 'ai-chapter-summary',
          targetRef: summaryTargetRef,
          title: translate('aiTour.chapterSummary.title'),
          description: translate('aiTour.chapterSummary.description'),
        },
      ],
      { tourId: 'ai-features-chapter-summary', insets: { top: 0 } }
    );
  }, [isFocused, isPro, isLoading, verses, startAiTour, translate]);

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
    if (!isLoading && verses && verses.length > 0) {
      markChapterRead(bookId, chapter);
    }
  }, [isLoading, verses, bookId, chapter, markChapterRead]);

  useEffect(() => {
    if (!isFocused || isLoading || !verses?.length) return;
    capture('chapter_read', { book_id: bookId, chapter, translation_id: translationId });
  }, [isFocused, isLoading, verses, bookId, chapter, translationId]);

  useEffect(() => {
    if (!isPro && computeStreak(readDays) === 3) void maybeRequestReview();
  }, [isPro, readDays]);

  useEffect(() => {
    const streak = computeStreak(readDays);
    if (STREAK_MILESTONES.includes(streak)) capture('reading_streak_reached', { days: streak });
  }, [readDays]);

  const isPlanDayEnd = session !== null && session.bookId === bookId && session.lastChapter === chapter;

  const handleFinishPlanDay = useCallback(() => {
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

  useEffect(() => {
    if (selection == null || !isPro) return;
    startAiTour(
      [
        {
          id: 'ai-explain',
          targetRef: explainTargetRef,
          title: translate('aiTour.explain.title'),
          description: translate('aiTour.explain.description'),
          delayBefore: 400,
        },
        {
          id: 'ai-prayer',
          targetRef: prayerTargetRef,
          title: translate('aiTour.prayer.title'),
          description: translate('aiTour.prayer.description'),
        },
      ],
      { tourId: 'ai-features-reader', insets: { top: 0 } }
    );
  }, [selection, isPro, startAiTour, translate]);

  const contentKey = `${translationId}:${bookId}:${chapter}`;
  const [selectionKey, setSelectionKey] = useState(contentKey);
  if (selectionKey !== contentKey) {
    setSelectionKey(contentKey);
    setSelection(null);
    setDragSelection(null);
    setExplainRange(null);
    setPrayerRange(null);
    setNoteRange(null);
  }

  const handleVersePress = (verse: number) => {
    hapticSelect();
    setSelection({ start: verse, end: verse });
  };

  const setDrag = useCallback(
    (range: VerseRange | null) => {
      dragRef.current = range != null ? { key: contentKey, range } : null;
      setDragSelection(range);
    },
    [contentKey]
  );

  const handleDragSelectStart = useCallback(
    (verse: number) => {
      hapticSelect();
      setSelection(null);
      setDrag({ start: verse, end: verse });
    },
    [setDrag]
  );

  const handleDragSelectUpdate = useCallback(
    (verse: number) => {
      const prev = dragRef.current;
      if (prev == null || prev.key !== contentKey) return;
      const next = normalizeRange(prev.range.start, verse);
      if (next.start === prev.range.start && next.end === prev.range.end) return;
      hapticSelect();
      setDrag(next);
    },
    [setDrag, contentKey]
  );

  const handleDragSelectEnd = useCallback(() => {
    const prev = dragRef.current;
    setDrag(null);
    if (prev != null && prev.key === contentKey) setSelection(prev.range);
  }, [setDrag, contentKey]);

  const handlePickColor = useCallback(
    (color: HighlightColor) => {
      const access = accessRef.current;
      if (!access) return;
      if (selection == null) return;
      if (!access.isPro) {
        setSelection(null);
        access.openPro('reader_verse_highlight');
        return;
      }
      hapticConfirm();
      const verses = rangeVerses(selection);
      setHighlightRange(bookId, chapter, verses, color);
      capture('highlight_created', { color, book_id: bookId, chapter, verse_count: verses.length });
      setSelection(null);
    },
    [selection, bookId, chapter, setHighlightRange]
  );

  const handleRemoveHighlight = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (!access.isPro) {
      setSelection(null);
      access.openPro('reader_verse_highlight');
      return;
    }
    const verses = rangeVerses(selection);
    removeHighlightRange(bookId, chapter, verses);
    capture('highlight_removed', { book_id: bookId, chapter, verse_count: verses.length });
    setSelection(null);
  }, [selection, bookId, chapter, removeHighlightRange]);

  const handleToggleBookmark = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (!access.isPro) {
      setSelection(null);
      access.openPro('reader_verse_bookmark');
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
  }, [selection, bookId, chapter, toggleBookmarkRange]);

  const closeVerseSheet = useCallback(() => setSelection(null), []);

  const handleOpenNote = useCallback(() => {
    const access = accessRef.current;
    if (!access) return;
    if (selection == null) return;
    if (!access.isPro) {
      setSelection(null);
      access.openPro('reader_verse_note');
      return;
    }
    setNoteRange(selection);
    setSelection(null);
  }, [selection]);

  const closeNoteEditor = useCallback(() => setNoteRange(null), []);

  const handleSaveNote = useCallback(
    (body: string) => {
      const access = accessRef.current;
      if (!access?.isPro) return;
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
    [noteRange, bookId, chapter, setNote]
  );

  const handleDeleteNote = useCallback(() => {
    const access = accessRef.current;
    if (!access?.isPro) return;
    if (noteRange == null) return;
    hapticWarning();
    removeNote(bookId, chapter, noteRange.start);
    capture('note_deleted', {
      book_id: bookId,
      chapter,
      verse_count: noteRange.end - noteRange.start + 1,
    });
    setNoteRange(null);
  }, [noteRange, bookId, chapter, removeNote]);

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
    setExplainMode('explain');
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
      setTranslation(id);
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
      const prevMaxCh = await getMaxChapter(translationId, bookId - 1);
      setPosition(bookId - 1, prevMaxCh);
    }
  }, [chapter, bookId, translationId, setChapter, setPosition]);

  const handleNextChapter = useCallback(async () => {
    const maxCh = await getMaxChapter(translationId, bookId);
    if (chapter < maxCh) {
      setChapter(chapter + 1);
    } else if (bookId < 66) {
      setPosition(bookId + 1, 1);
    }
  }, [chapter, bookId, translationId, setChapter, setPosition]);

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
    bookName,
    bookPickerVisible,
    translationPickerVisible,
    setBookPickerVisible,
    setTranslationPickerVisible,
    handleBookChapterSelect,
    handleTranslationSelect,
    handleTranslationUpsell,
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
    explainTargetRef,
    prayerTargetRef,
    summaryTargetRef,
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
    noteEditorVisible: noteRange != null,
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
    summaryVisible,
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
