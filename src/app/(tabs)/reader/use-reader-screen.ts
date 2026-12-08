import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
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

/**
 * Streak lengths worth capturing as a milestone event. Deliberately sparse — a
 * `reading_streak_reached` on every consecutive day would be high-volume and add
 * nothing over `chapter_read`, which already carries daily reading activity.
 */
const STREAK_MILESTONES = [3, 7, 14, 30, 100];

export default function useReaderScreen() {
  const { translationId, bookId, chapter, setTranslation, setPosition, setChapter } = useReaderStore();
  const router = useRouter();
  const translate = useTranslate();
  // NativeTabs keeps every tab screen mounted in the background for instant
  // switching — without this, a mount-gated effect (like the chapter-summary
  // tour below) fires as soon as its data loads, even while a DIFFERENT tab is
  // visible, and the tour overlay (a root-level Modal) shows up wherever the
  // user actually is.
  const isFocused = useIsFocused();

  // Pull cross-device study changes when the Reader gains focus, so highlights
  // made on another device show up here without waiting for app foreground.
  useSyncOnFocus();

  const session = usePlanReadingStore((s) => s.session);
  const clearSession = usePlanReadingStore((s) => s.clearSession);
  const markComplete = useMarkPlanDayComplete();
  const markChapterRead = useReadingProgressStore((s) => s.markChapterRead);
  const readDays = useReadingProgressStore((s) => s.readDays);

  // Highlights + bookmarks (Pro only). Per-chapter lookups feed both the
  // verse rendering and the open action sheet.
  const isPro = useIsPro();
  const { openPro } = useProGate();
  const chapterHighlights = useChapterHighlights(bookId, chapter);
  const { setHighlightRange, removeHighlightRange } = useHighlightActions(translationId);
  const chapterBookmarks = useChapterBookmarks(bookId, chapter);
  const { toggleBookmarkRange } = useBookmarkActions(translationId);
  const chapterNotes = useChapterNotes(bookId, chapter);
  const { setNote, removeNote } = useNoteActions(translationId);
  // The committed selection driving the VerseActionSheet (single verse or a
  // contiguous range — `start === end` for one verse). `dragSelection` is the
  // live range while the long-press-drag gesture is in progress; on release it
  // becomes `selection` and the sheet opens.
  const [selection, setSelection] = useState<VerseRange | null>(null);
  const [dragSelection, setDragSelection] = useState<VerseRange | null>(null);
  // Ref mirror of `dragSelection` (stamped with its content key) so the gesture
  // handlers can read the live range without a functional update — and a stale
  // range left behind by a mid-drag chapter change is dropped, not committed.
  const dragRef = useRef<{ key: string; range: VerseRange } | null>(null);
  // The range whose note is being edited (drives the NoteEditorModal). Separate
  // from `selection` so opening the editor can close the action sheet.
  const [noteRange, setNoteRange] = useState<VerseRange | null>(null);

  // First-time AI-features tour: spotlights the Explain/Prayer buttons inside
  // VerseActionSheet the first time a Pro user opens it. `useTourPersistence`
  // handles the "show only once" gating itself (AsyncStorage-backed), so no
  // separate store is needed here (unlike `review-prompt.ts`'s pattern, which
  // predates this library). Refs point at the ref-carrying Views wrapping the
  // buttons in VerseActionSheet — Button itself doesn't forward refs.
  const explainTargetRef = useRef<ComponentRef<typeof View>>(null);
  const prayerTargetRef = useRef<ComponentRef<typeof View>>(null);
  const summaryTargetRef = useRef<ComponentRef<typeof View>>(null);
  const { startTour: startAiTour } = useTourPersistence(AsyncStorage);

  // AI state
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const [explainRange, setExplainRange] = useState<VerseRange | null>(null);
  const [explainMode, setExplainMode] = useState<'explain' | 'explain_simple'>('explain');
  const [summaryVisible, setSummaryVisible] = useState(false);
  const [prayerRange, setPrayerRange] = useState<VerseRange | null>(null);

  // Plan-day completion celebration (replaces the old success toast). `finished`
  // distinguishes "day done" from "whole plan done" for the copy. Null = hidden.
  const [planComplete, setPlanComplete] = useState<{ finished: boolean } | null>(null);

  const [bookPickerVisible, setBookPickerVisible] = useState(false);
  const [translationPickerVisible, setTranslationPickerVisible] = useState(false);

  const { data: verses, isLoading } = useVerses(translationId, bookId, chapter);
  const { data: bookName } = useBookName(translationId, bookId);

  // Separate tour instance (own tourId) from the verse-sheet Explain/Prayer
  // tour above — this spotlights the chapter-summary button in ChapterNavBar,
  // fires once the chapter has actually loaded for a Pro user, and isn't tied
  // to any tap gesture (the button is always visible, not opened on demand).
  // Gated on `isFocused` — the Reader stays mounted in the background when
  // another tab is active (NativeTabs), so without this the tour could fire
  // (and its overlay render) while the user is looking at a different screen.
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
      // insets.top: 0 cancels the library's Android-only measureTopOffset — it
      // assumes measureInWindow excludes the status bar, but edge-to-edge
      // (default since Expo SDK 55) makes it already include it, so the
      // uncorrected offset pushed every Android spotlight/tooltip down.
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

  // Local-first reading tracking: a chapter counts as read once its verses are on
  // screen; this also stamps "read today" for the streak. Idempotent in the store.
  useEffect(() => {
    if (!isLoading && verses && verses.length > 0) {
      markChapterRead(bookId, chapter);
    }
  }, [isLoading, verses, bookId, chapter, markChapterRead]);

  // Analytics counterpart of the effect above, but ADDITIONALLY gated on
  // `isFocused`. NativeTabs keeps the Reader mounted in the background, so a
  // data-ready-only effect fires for a tab the user isn't looking at — harmless
  // for the local store (idempotent, and the chapter genuinely is their position)
  // but it would report phantom reads to analytics. Same trap the AI tours hit.
  useEffect(() => {
    if (!isFocused || isLoading || !verses?.length) return;
    capture('chapter_read', { book_id: bookId, chapter, translation_id: translationId });
  }, [isFocused, isLoading, verses, bookId, chapter, translationId]);

  // Second review-prompt trigger, for free/guest readers only — Pro users are
  // already covered by the whole-plan-completion trigger above, and gating this
  // to non-Pro avoids the two triggers racing for the same once-per-install ask.
  // A 3-day reading streak is an early but real satisfaction signal for readers
  // who may never touch Pro-gated Plans. Reacts to `readDays` itself (not the
  // per-chapter effect above) so it only fires the day the streak advances, not
  // on every chapter view.
  useEffect(() => {
    if (!isPro && computeStreak(readDays) === 3) void maybeRequestReview();
  }, [isPro, readDays]);

  // Streak milestones. Keyed on `readDays` (like the review prompt above), so it
  // fires the day a streak advances rather than on every chapter view. Limited to
  // a few milestone lengths — capturing every day would be a high-volume event
  // that says little more than `chapter_read` already does.
  useEffect(() => {
    const streak = computeStreak(readDays);
    if (STREAK_MILESTONES.includes(streak)) capture('reading_streak_reached', { days: streak });
  }, [readDays]);

  // Offer "finish today's reading" only when reading the active plan day's last
  // chapter — reachable by scrolling to the end of the passage (the CTA lives in
  // the list footer), so it's an intentional, read-through completion.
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
          // Show the celebration modal; session clear + navigate-back happen when
          // the user taps Continue (see handlePlanCompleteContinue), so navigating
          // away doesn't unmount the modal before it's seen.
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
    // Finishing a whole plan is a high-satisfaction "goal achieved" moment —
    // ask after the celebration lands, not on top of it.
    if (planComplete?.finished) void maybeRequestReview();
    setPlanComplete(null);
    clearSession();
    if (router.canGoBack()) router.back();
  }, [planComplete, clearSession, router]);

  // Fire the first-time AI tour whenever the action sheet opens — single-verse
  // tap or the end of a drag-selection alike (both commit `selection`). The
  // 400ms `delayBefore` covers gorhom's BottomSheet animate-in before the
  // library measures the spotlight target; `useTourPersistence` no-ops if this
  // tour has already been shown on this device.
  useEffect(() => {
    if (selection == null) return;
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
      // insets.top: 0 — see the chapter-summary tour above for why.
      { tourId: 'ai-features-reader', insets: { top: 0 } }
    );
  }, [selection, startAiTour, translate]);

  // A committed or in-progress selection belongs to this book/chapter and
  // translation — drop it when any of those change (matches the reader.md edge
  // case: no stale selection or stale AI output after a translation switch).
  // Guarded setState-during-render, the documented alternative to an effect
  // for deriving a reset off a changed key.
  const contentKey = `${translationId}:${bookId}:${chapter}`;
  const [selectionKey, setSelectionKey] = useState(contentKey);
  if (selectionKey !== contentKey) {
    setSelectionKey(contentKey);
    setSelection(null);
    // `dragRef` deliberately not reset here (ref writes in render are off-limits)
    // — its key stamp makes a stale range harmless: `handleDragSelectEnd`
    // compares keys before committing.
    setDragSelection(null);
    setExplainRange(null);
    setPrayerRange(null);
    setNoteRange(null);
  }

  // Verse study actions are Pro. The verse is only rendered as a pressable for Pro
  // users (see the Reader's renderVerse — non-Pro verses are plain, non-interactive
  // text), so this opens the action sheet. The `!isPro` guard is defense-in-depth.
  const handleVersePress = useCallback(
    (verse: number) => {
      if (!isPro) return;
      hapticSelect();
      setSelection({ start: verse, end: verse });
    },
    [isPro]
  );

  // Long-press + drag multi-verse selection. The pan gesture reports the verse
  // under the finger; the range stays anchored where the press started.
  const setDrag = useCallback(
    (range: VerseRange | null) => {
      dragRef.current = range != null ? { key: contentKey, range } : null;
      setDragSelection(range);
    },
    [contentKey]
  );

  const handleDragSelectStart = useCallback(
    (verse: number) => {
      if (!isPro) return;
      hapticSelect();
      setSelection(null); // close any open sheet while a new drag begins
      setDrag({ start: verse, end: verse });
    },
    [isPro, setDrag]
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
      if (selection == null) return;
      hapticConfirm();
      const verses = rangeVerses(selection);
      setHighlightRange(bookId, chapter, verses, color);
      capture('highlight_created', { color, book_id: bookId, chapter, verse_count: verses.length });
      setSelection(null);
    },
    [selection, bookId, chapter, setHighlightRange]
  );

  const handleRemoveHighlight = useCallback(() => {
    if (selection == null) return;
    const verses = rangeVerses(selection);
    removeHighlightRange(bookId, chapter, verses);
    capture('highlight_removed', { book_id: bookId, chapter, verse_count: verses.length });
    setSelection(null);
  }, [selection, bookId, chapter, removeHighlightRange]);

  // Bookmark toggles in place (sheet stays open so the state change is visible).
  const handleToggleBookmark = useCallback(() => {
    if (selection == null) return;
    hapticConfirm();
    const verses = rangeVerses(selection);
    // `toggleBookmarkRange` reads the pre-toggle state and returns the
    // resulting state — capture that rather than the state we just left.
    const enabled = toggleBookmarkRange(bookId, chapter, verses);
    capture('bookmark_toggled', {
      enabled: enabled ?? false,
      book_id: bookId,
      chapter,
      verse_count: verses.length,
    });
  }, [selection, bookId, chapter, toggleBookmarkRange]);

  const closeVerseSheet = useCallback(() => setSelection(null), []);

  // Notes: the sheet's Note action closes the sheet and opens the editor for the
  // same range; save/delete write through the note store (anchored on the
  // range's start verse).
  const handleOpenNote = useCallback(() => {
    if (selection == null) return;
    setNoteRange(selection);
    setSelection(null);
  }, [selection]);

  const closeNoteEditor = useCallback(() => setNoteRange(null), []);

  const handleSaveNote = useCallback(
    (body: string) => {
      if (noteRange == null) return;
      hapticConfirm();
      const verseEnd = noteRange.end > noteRange.start ? noteRange.end : null;
      setNote(bookId, chapter, noteRange.start, body, verseEnd);
      // Length only — the note body is user-authored content and never leaves the device.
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
    if (selection == null) return;
    setExplainRange(selection);
    setExplainMode('explain');
    setSelection(null);
  }, [selection]);

  const handleToggleExplainMode = useCallback((mode: 'explain' | 'explain_simple') => {
    setExplainMode(mode);
  }, []);

  const closeExplainSheet = useCallback(() => setExplainRange(null), []);

  const handleOpenPray = useCallback(() => {
    if (selection == null) return;
    setPrayerRange(selection);
    setSelection(null);
  }, [selection]);

  const closePrayerSheet = useCallback(() => setPrayerRange(null), []);

  const handleOpenSummary = useCallback(() => {
    if (!isPro) {
      openPro('chapter_summary');
      return;
    }
    setSummaryVisible(true);
  }, [isPro, openPro]);

  const closeSummarySheet = useCallback(() => setSummaryVisible(false), []);

  const handleBookChapterSelect = useCallback(
    (newBookId: number, newChapter: number) => {
      // Manually choosing different content ends the plan-reading session.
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

  // Tapping a Pro-gated translation closes the picker and opens the paywall.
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

  // ── Selection-derived values for the action sheet ──────────────────────────
  // "Remove highlight" shows when ANY selected verse is highlighted (it clears
  // the whole range); the color checkmark shows only when every selected verse
  // shares one color.
  const selectionColors = selection != null ? rangeVerses(selection).map((v) => chapterHighlights[v] ?? null) : [];
  const selectionHasHighlight = selectionColors.some((c) => c != null);
  const selectionColor =
    selectionColors.length > 0 && selectionColors.every((c) => c != null && c === selectionColors[0])
      ? selectionColors[0]
      : null;
  const selectionAllBookmarked = selection != null && rangeVerses(selection).every((v) => chapterBookmarks.has(v));
  // The note anchored at the range's start verse — prefills the editor and
  // switches the action between "add note" and "edit note".
  const selectionNote = selection != null ? (chapterNotes[selection.start] ?? null) : null;
  const noteForEditor = noteRange != null ? (chapterNotes[noteRange.start] ?? null) : null;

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
    // Selection
    selection,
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
    // Highlights
    chapterHighlights,
    selectionColor,
    selectionHasHighlight,
    handlePickColor,
    handleRemoveHighlight,
    // Bookmarks
    chapterBookmarks,
    selectionAllBookmarked,
    handleToggleBookmark,
    // Notes
    selectionHasNote: selectionNote != null,
    handleOpenNote,
    noteEditorVisible: noteRange != null,
    noteEditorReference: noteRange != null ? formatRangeReference(bookName ?? '', chapter, noteRange) : '',
    noteEditorBody: noteForEditor?.body ?? '',
    noteEditorHasExisting: noteForEditor != null,
    handleSaveNote,
    handleDeleteNote,
    closeNoteEditor,
    // AI — Explain
    explainVisible: explainRange != null,
    explainReference: explainRange != null ? formatRangeReference(bookName ?? '', chapter, explainRange) : '',
    explainMode,
    explainContent: explainQuery.data?.content ?? null,
    explainLoading: explainQuery.isFetching,
    explainError: explainQuery.error as AiGenerateError | null,
    handleOpenExplain,
    handleToggleExplainMode,
    closeExplainSheet,
    retryExplain: explainQuery.refetch,
    // AI — Chapter Summary
    summaryVisible,
    summaryContent: summaryQuery.data?.content ?? null,
    summaryLoading: summaryQuery.isFetching,
    summaryError: summaryQuery.error as AiGenerateError | null,
    handleOpenSummary,
    closeSummarySheet,
    retrySummary: summaryQuery.refetch,
    // AI — Prayer prompt
    prayerVisible: prayerRange != null,
    prayerReference: prayerRange != null ? formatRangeReference(bookName ?? '', chapter, prayerRange) : '',
    prayerContent: prayerQuery.data?.content ?? null,
    prayerLoading: prayerQuery.isFetching,
    prayerError: prayerQuery.error as AiGenerateError | null,
    handleOpenPray,
    closePrayerSheet,
    retryPrayer: prayerQuery.refetch,
  };
}
