import { type ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type View } from 'react-native';
import { useIsFocused, useRouter } from 'expo-router';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useTourPersistence } from '@wrack/react-native-tour-guide';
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
import { VERSES_OF_THE_DAY } from '@/data/verses-of-the-day';
import type { AiGenerateError } from '@/types/ai';
import type { TimeOfDay } from '@/components/organisms';

function pickRandomVerseRef() {
  return VERSES_OF_THE_DAY[Math.floor(Math.random() * VERSES_OF_THE_DAY.length)];
}

function getTimeOfDay(): TimeOfDay {
  const hour = new Date().getHours();
  if (hour < 12) return 'morning';
  if (hour < 18) return 'noon';
  return 'night';
}

const GREETING_KEY = {
  morning: 'home.greetingMorning',
  noon: 'home.greetingAfternoon',
  night: 'home.greetingEvening',
} as const satisfies Record<TimeOfDay, string>;

const SUBTITLE_KEY = {
  morning: 'home.subtitleMorning',
  noon: 'home.subtitleAfternoon',
  night: 'home.subtitleEvening',
} as const satisfies Record<TimeOfDay, string>;

export function useHomeScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';
  const isFocused = useIsFocused();

  useSyncOnFocus();

  const translationId = useReaderStore((s) => s.translationId);
  const bookId = useReaderStore((s) => s.bookId);
  const chapter = useReaderStore((s) => s.chapter);
  const { data: bookName } = useBookName(translationId, bookId);
  const translationLabel = TRANSLATIONS[translationId].label;

  const activePlans = useActivePlans();

  const isPro = useIsPro();
  const { openPro, requiresAccount } = useProGate();

  const verseRef = useMemo(() => pickRandomVerseRef(), []);
  const votdVerseQuery = useVerse(translationId, verseRef.bookId, verseRef.chapter, verseRef.verse);
  const { data: votdBookName } = useBookName(translationId, verseRef.bookId);
  const verseText = votdVerseQuery.data?.text ?? '';
  const verseLoading = votdVerseQuery.isLoading;
  const verseOfTheDay = useMemo(
    () => ({
      bookId: verseRef.bookId,
      chapter: verseRef.chapter,
      verse: verseRef.verse,
      ref: `${votdBookName ?? ''} ${verseRef.chapter}.${verseRef.verse}`.trim(),
    }),
    [verseRef, votdBookName]
  );

  const devotionalTargetRef = useRef<ComponentRef<typeof View>>(null);
  const { startTour: startHomeAiTour } = useTourPersistence(AsyncStorage);

  useEffect(() => {
    if (!isFocused || !isPro || verseLoading || !verseText) return;
    startHomeAiTour(
      [
        {
          id: 'ai-devotional',
          targetRef: devotionalTargetRef,
          title: translate('aiTour.devotional.title'),
          description: translate('aiTour.devotional.description'),
        },
      ],
      { tourId: 'ai-features-home', insets: { top: 5 } }
    );
  }, [isFocused, isPro, verseLoading, verseText, startHomeAiTour, translate]);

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

  const timeOfDay = getTimeOfDay();
  // const timeOfDay = 'morning' as TimeOfDay; // TODO: re-enable time-of-day greeting when the design is ready for it
  const greetingKey = GREETING_KEY[timeOfDay];
  const subtitleKey = SUBTITLE_KEY[timeOfDay];

  const readChapters = useReadingProgressStore((s) => s.readChapters);
  const readDays = useReadingProgressStore((s) => s.readDays);
  const highlightCount = useCurrentUserHighlights().length;
  const stats = useMemo(
    () => ({
      progressPercent: Math.round((Object.keys(readChapters).length / TOTAL_BIBLE_CHAPTERS) * 100),
      streak: computeStreak(readDays),
      highlightCount,
    }),
    [readChapters, readDays, highlightCount]
  );

  const handleContinueReading = () => {
    router.push('/(tabs)/reader');
  };

  const handleVerseOfTheDay = () => {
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

  const handleSignIn = () => {
    router.push('/register');
  };

  const handleOpenPlan = (planId: string) => {
    router.push(`/(tabs)/plans/${planId}`);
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
    isAuthenticated,
    isPro,
    showProCta: !isPro,
    timeOfDay,
    greetingKey,
    subtitleKey,
    verseOfTheDay,
    verseText,
    verseLoading,
    bookName: bookName ?? '',
    chapter,
    translationLabel,
    stats,
    activePlans,
    handleContinueReading,
    handleVerseOfTheDay,
    handleShareVerse,
    handleExplorePlans,
    handleSignIn,
    handleOpenPlan,
    handleOpenPaywall,
    proRequiresAccount: requiresAccount,
    devotionalVisible,
    devotionalContent: devotionalQuery.data?.content ?? null,
    devotionalLoading: devotionalQuery.isFetching,
    devotionalError: devotionalQuery.error as AiGenerateError | null,
    devotionalTargetRef,
    handleOpenDevotional,
    closeDevotionalSheet,
    retryDevotional: devotionalQuery.refetch,
  };
}
