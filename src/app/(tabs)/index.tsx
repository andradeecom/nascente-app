import { useMemo } from 'react';
import { ScrollView } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { CalendarCheck } from 'lucide-react-native';
import { SafeAreaView } from '@/components/atoms';
import {
  AiDevotionalSheet,
  WelcomeHeader,
  VerseOfTheDayCard,
  ContinueReadingCard,
  StatsRow,
  ActivePlansSection,
  ProLockCard,
} from '@/components/organisms';
import { useHomeScreen } from '@/hooks/use-home-screen';

export default function HomeScreen() {
  const {
    translate,
    isPro,
    timeOfDay,
    greetingKey,
    subtitleKey,
    verseOfTheDay,
    verseText,
    verseLoading,
    bookName,
    chapter,
    translationLabel,
    stats,
    activePlans,
    handleContinueReading,
    handleVerseOfTheDay,
    handleShareVerse,
    handleExplorePlans,
    handleOpenPlan,
    handleOpenPaywall,
    proRequiresAccount,
    devotionalVisible,
    devotionalContent,
    devotionalLoading,
    devotionalError,
    devotionalTargetRef,
    handleOpenDevotional,
    closeDevotionalSheet,
    retryDevotional,
  } = useHomeScreen();

  const statItems = useMemo(
    () => [
      { value: `${stats.progressPercent}%`, label: translate('home.progress') },
      { value: stats.streak, label: translate('home.streak') },
      isPro
        ? { value: stats.highlightCount, label: translate('home.highlights') }
        : { value: '—', label: translate('home.highlights'), muted: true },
    ],
    [stats, isPro, translate]
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <WelcomeHeader greeting={translate(greetingKey)} subtitle={translate(subtitleKey)} timeOfDay={timeOfDay} />

        <VerseOfTheDayCard
          title={translate('home.verseOfTheDay')}
          verseText={verseLoading && !verseText ? translate('common.loading') : verseText}
          reference={verseOfTheDay.ref}
          actionLabel={translate('home.readInContext')}
          onPress={handleVerseOfTheDay}
          onShare={verseText ? handleShareVerse : undefined}
          onDevotional={isPro ? handleOpenDevotional : undefined}
          devotionalTargetRef={devotionalTargetRef}
        />

        <ContinueReadingCard
          title={translate('home.continueReading')}
          bookName={bookName}
          chapter={chapter}
          translationLabel={translationLabel}
          progressPercent={8}
          onPress={handleContinueReading}
        />

        <StatsRow stats={statItems} />

        {isPro ? (
          <ActivePlansSection
            title={translate('home.activePlans')}
            exploreLabel={translate('home.explore')}
            emptyLabel={translate('home.noActivePlans')}
            nextLabel={translate('plans.next')}
            plans={activePlans.data ?? []}
            onExplore={handleExplorePlans}
            onPlanPress={handleOpenPlan}
          />
        ) : (
          <ProLockCard
            icon={CalendarCheck}
            title={translate('plans.proLock.title')}
            description={translate('plans.proLock.description')}
            ctaLabel={translate('plans.proLock.action')}
            hint={proRequiresAccount ? translate('paywall.requiresAccount') : undefined}
            onPress={handleOpenPaywall}
          />
        )}
      </ScrollView>

      <AiDevotionalSheet
        visible={devotionalVisible}
        reference={verseOfTheDay.ref}
        content={devotionalContent}
        isLoading={devotionalLoading}
        error={devotionalError}
        onClose={closeDevotionalSheet}
        onRetry={retryDevotional}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  scroll: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[10],
    gap: theme.spacing[4],
  },
}));
