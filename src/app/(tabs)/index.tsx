import { ScrollView, View, useWindowDimensions } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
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
import { useHomeScreen } from '@/hooks';

export default function HomeScreen() {
  const {
    translate,
    isPro,
    dateLabel,
    hasStarted,
    retryVerse,
    verseOfTheDay,
    verseText,
    verseLoading,
    bookName,
    chapter,
    translationLabel,
    statItems,
    activePlans,
    handleContinueReading,
    handleVerseOfTheDay,
    handleShareVerse,
    handleExplorePlans,
    handleOpenPaywall,
    proRequiresAccount,
    devotionalVisible,
    devotionalContent,
    devotionalLoading,
    devotionalError,
    handleOpenDevotional,
    closeDevotionalSheet,
    retryDevotional,
  } = useHomeScreen();

  const { width, fontScale } = useWindowDimensions();
  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <WelcomeHeader date={dateLabel} />

        <VerseOfTheDayCard
          verseText={verseText}
          loading={verseLoading}
          onRetry={() => void retryVerse()}
          reference={verseOfTheDay.ref}
          onPress={handleVerseOfTheDay}
          onShare={handleShareVerse}
          onDevotional={handleOpenDevotional}
        />

        <View style={[styles.split, width / fontScale < 340 && styles.stacked]}>
          <ContinueReadingCard
            title={translate(hasStarted ? 'home.continueReading' : 'home.startReading')}
            bookName={bookName}
            chapter={chapter}
            translationLabel={translationLabel}
            onPress={handleContinueReading}
          />

          <StatsRow stats={statItems} />
        </View>

        {isPro ? (
          <ActivePlansSection
            title={translate('home.readingPlans')}
            exploreLabel={translate('home.explore')}
            emptyLabel={activePlans.data?.length ? undefined : translate('home.choosePlan')}
            onExplore={handleExplorePlans}
          />
        ) : (
          <ProLockCard
            compact
            title={translate('home.readingPlans')}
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
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  scroll: { flexGrow: 1 },
  split: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: theme.colors.semantic.bgTertiary },
  stacked: { flexDirection: 'column' },
}));
