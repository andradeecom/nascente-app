import { requestVerseJump } from '@/stores/verse-jump';
import { usePlanReadingStore } from '@/stores/plan-reading';
import { useCallback, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useTranslate } from '@/i18n';
import { useAuthStore } from '@/stores/auth';
import { useReaderStore } from '@/stores/reader';
import { useLocaleStore } from '@/stores/locale';
import { computeStreak, useReadingProgressStore } from '@/stores/reading-progress';
import { useSyncOnFocus } from '@/hooks/use-sync';
import { useCurrentUserHighlights } from '@/hooks/use-highlights';
import { useIsPro, useProGate } from '@/hooks/use-profile';
import { useBookName, useVerse } from '@/hooks/use-bible';
import { useActivePlans } from '@/hooks/use-reading-plans';
import { useAiGenerate } from '@/hooks/use-ai-generate';
import { TOTAL_BIBLE_CHAPTERS, TRANSLATIONS } from '@/types/bible';
import type { AiGenerateError } from '@/types/ai';
import { dailyVerse } from '@/data/verses-of-the-day';

function useToday() {
  const [today, setToday] = useState(() => new Date());
  useFocusEffect(
    useCallback(() => {
      const refresh = () => setToday(new Date());
      refresh();
      const subscription = AppState.addEventListener('change', (state) => {
        if (state === 'active') refresh();
      });
      const timer = setInterval(() => {
        const now = new Date();
        setToday((current) => (current.toDateString() === now.toDateString() ? current : now));
      }, 60000);
      return () => {
        subscription.remove();
        clearInterval(timer);
      };
    }, [])
  );
  return today;
}

export function useHomeScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const today = useToday();
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';

  useSyncOnFocus();

  const translationId = useReaderStore((s) => s.translationId);
  const bookId = useReaderStore((s) => s.bookId);
  const chapter = useReaderStore((s) => s.chapter);
  const { data: bookName } = useBookName(translationId, bookId);
  const translationLabel = TRANSLATIONS[translationId].label;

  const activePlans = useActivePlans();

  const isPro = useIsPro();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { openPro, requiresAccount } = useProGate();

  const verseRef = dailyVerse(today);
  const votdVerseQuery = useVerse(translationId, verseRef.bookId, verseRef.chapter, verseRef.verse);
  const { data: votdBookName } = useBookName(translationId, verseRef.bookId);
  const verseText = votdVerseQuery.data?.text ?? '';
  const verseLoading = votdVerseQuery.isLoading;
  const verseOfTheDay = useMemo(
    () => ({
      bookId: verseRef.bookId,
      chapter: verseRef.chapter,
      verse: verseRef.verse,
      ref: `${votdBookName ?? ''} ${verseRef.chapter}:${verseRef.verse}`.trim(),
    }),
    [verseRef, votdBookName]
  );

  const [devotionalVisible, setDevotionalVisible] = useState(false);
  const devotionalQuery = useAiGenerate({
    translationId,
    bookId: verseOfTheDay.bookId,
    chapter: verseOfTheDay.chapter,
    verseStart: verseOfTheDay.verse,
    verseEnd: verseOfTheDay.verse,
    promptType: 'devotional',
    passageText: verseText,
    locale: locale as 'en' | 'es' | 'pt',
    reference: verseOfTheDay.ref,
    enabled: devotionalVisible && isPro && verseText.length > 0,
  });

  const readChapters = useReadingProgressStore((s) => s.readChapters);
  const readDays = useReadingProgressStore((s) => s.readDays);
  const highlightCount = useCurrentUserHighlights().length;
  const stats = {
    progressPercent: Math.round((Object.keys(readChapters).length / TOTAL_BIBLE_CHAPTERS) * 100),
    streak: computeStreak(readDays),
    highlightCount,
  };

  const statItems = [
    { value: `${stats.progressPercent}%`, label: translate('home.bibleRead') },
    {
      value: translate(stats.streak === 1 ? 'home.oneDay' : 'home.days', { n: stats.streak }),
      label: translate('home.streak'),
    },
    ...(isAuthenticated ? [{ value: String(stats.highlightCount), label: translate('home.highlights') }] : []),
  ];

  const handleContinueReading = () => {
    router.push('/(tabs)/reader');
  };

  const handleVerseOfTheDay = () => {
    usePlanReadingStore.getState().clearSession();
    requestVerseJump(verseRef);
    useReaderStore.getState().setPosition(verseOfTheDay.bookId, verseOfTheDay.chapter);
    router.push('/(tabs)/reader');
  };

  const handleShareVerse = () => {
    router.push({
      pathname: '/share-verse',
      params: {
        translationId,
        bookId: String(verseRef.bookId),
        chapter: String(verseRef.chapter),
        verseStart: String(verseRef.verse),
        verseEnd: String(verseRef.verse),
        source: 'verse_of_the_day',
      },
    });
  };

  const handleExplorePlans = () => {
    router.push('/(tabs)/plans');
  };

  const handleOpenPaywall = useCallback(() => openPro('home_plans'), [openPro]);

  const handleOpenDevotional = useCallback(() => {
    if (!isPro) {
      openPro('home_devotional');
      return;
    }
    setDevotionalVisible(true);
  }, [isPro, openPro]);

  const closeDevotionalSheet = useCallback(() => setDevotionalVisible(false), []);

  return {
    translate,
    isPro,
    dateLabel: today.toLocaleDateString(locale, { day: 'numeric', month: 'short' }),
    hasStarted: Object.keys(readChapters).length > 0 || bookId !== 1 || chapter !== 1,
    retryVerse: votdVerseQuery.refetch,
    verseOfTheDay,
    verseText,
    verseLoading,
    bookName: bookName ?? '',
    chapter,
    translationLabel,
    statItems,
    activePlans,
    handleContinueReading,
    handleVerseOfTheDay,
    handleShareVerse,
    handleExplorePlans,
    handleOpenPaywall,
    proRequiresAccount: requiresAccount,
    devotionalVisible: isPro && devotionalVisible,
    devotionalContent: devotionalQuery.data?.content ?? null,
    devotionalLoading: devotionalQuery.isFetching,
    devotionalError: devotionalQuery.error as AiGenerateError | null,

    handleOpenDevotional,
    closeDevotionalSheet,
    retryDevotional: devotionalQuery.refetch,
  };
}
