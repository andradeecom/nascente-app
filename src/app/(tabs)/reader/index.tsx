import { useCallback } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { GestureDetector } from 'react-native-gesture-handler';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Check } from 'lucide-react-native';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { ReaderHeader, ChapterNavBar } from '@/components/molecules';
import {
  AiExplainSheet,
  AiPrayerSheet,
  ChapterSummarySheet,
  PlanDayCompleteModal,
  BookChapterPicker,
  NoteEditorModal,
  TranslationPicker,
  VerseActionSheet,
} from '@/components/organisms';
import { useReaderStore } from '@/stores/reader';
import { useTranslate } from '@/i18n';
import { highlights as HIGHLIGHT_HEX } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { verseInRange } from '@/lib/verse-range';
import type { Verse } from '@/types/bible';
import useReaderScreen from './use-reader-screen';
import useVerseDragSelect from './use-verse-drag-select';
import { BUTTON_SIZES } from '@/components/atoms/Button';

const ThemedActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedCheck = withUnistyles(Check, (theme) => ({ color: theme.colors.semantic.bgPrimary }));

export default function ReaderScreen() {
  const {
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
    isFinishingPlanDay,
    handleFinishPlanDay,
    planComplete,
    handlePlanCompleteContinue,
    chapterHighlights,
    selection,
    dragSelection,
    selectionReference,
    selectionColor,
    selectionHasHighlight,
    handleVersePress,
    handleDragSelectStart,
    handleDragSelectUpdate,
    handleDragSelectEnd,
    handlePickColor,
    handleRemoveHighlight,
    closeVerseSheet,
    explainTargetRef,
    prayerTargetRef,
    summaryTargetRef,
    selectionAllBookmarked,
    handleToggleBookmark,
    selectionHasNote,
    handleOpenNote,
    noteEditorVisible,
    noteEditorReference,
    noteEditorBody,
    noteEditorHasExisting,
    handleSaveNote,
    handleDeleteNote,
    closeNoteEditor,
    explainVisible,
    explainReference,
    explainMode,
    explainContent,
    explainLoading,
    explainError,
    handleOpenExplain,
    handleToggleExplainMode,
    closeExplainSheet,
    retryExplain,
    summaryVisible,
    summaryContent,
    summaryLoading,
    summaryError,
    handleOpenSummary,
    closeSummarySheet,
    retrySummary,
    prayerVisible,
    prayerReference,
    prayerContent,
    prayerLoading,
    prayerError,
    handleOpenPray,
    closePrayerSheet,
    retryPrayer,
  } = useReaderScreen();
  const t = useTranslate();

  // Long-press-and-drag verse selection (Pro only — the gesture is a no-op for
  // non-Pro users, matching the inert-verses rule below). The pan sits beside
  // the list's native scroll gesture; 350ms still-finger activates it.
  const {
    listRef,
    gesture: selectGesture,
    onScroll: onListScroll,
    onListLayout,
    selecting,
  } = useVerseDragSelect({
    isPro,
    verses,
    onSelectStart: handleDragSelectStart,
    onSelectUpdate: handleDragSelectUpdate,
    onSelectEnd: handleDragSelectEnd,
  });

  const fontSize = useReaderStore((s) => s.fontSize);
  const readerFontSize = typography.reader.sizes[fontSize];
  const readerLineHeight = readerFontSize * typography.reader.lineHeightMultipliers[fontSize];

  // Live drag range wins over the committed selection for the visual tint —
  // while a drag is in progress there is no committed selection anyway.
  const tintRange = dragSelection ?? selection;

  const renderVerse = useCallback(
    ({ item }: { item: Verse }) => {
      const color = chapterHighlights[item.verse];
      const selected = verseInRange(tintRange, item.verse);
      const content = (
        <>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary} style={styles.verseNumber}>
            {item.verse}
          </Text>
          <Text
            style={[
              styles.verseText,
              { fontSize: readerFontSize, lineHeight: readerLineHeight },
              // Fixed dark text on the pastel highlight keeps it readable in every theme.
              color ? { backgroundColor: HIGHLIGHT_HEX[color], color: '#1A1A1A' } : null,
            ]}
          >
            {item.text}
          </Text>
        </>
      );

      // Verse study actions are Pro. For non-Pro users the verse is plain, non-
      // interactive text (no press, no feedback) — reading itself stays free.
      if (!isPro) {
        return <View style={[styles.verseRow, selected && styles.verseSelected]}>{content}</View>;
      }

      return (
        <Pressable
          onPress={() => handleVersePress(item.verse)}
          style={[styles.verseRow, selected && styles.verseSelected]}
        >
          {content}
        </Pressable>
      );
    },
    [readerFontSize, readerLineHeight, chapterHighlights, handleVersePress, isPro, tintRange]
  );

  // When reading a plan day, a "finish today's reading" CTA sits at the end of
  // the passage — only seen after scrolling through, so it confirms a read.
  const listFooter = isPlanDayEnd ? (
    <View style={styles.planFooter}>
      <Button
        size={BUTTON_SIZES.Large}
        fullWidth
        label={t('plans.reading.finishButton')}
        onPress={handleFinishPlanDay}
        disabled={isFinishingPlanDay}
        icon={<ThemedCheck size={18} strokeWidth={3} />}
      />
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ReaderHeader
        bookName={bookName}
        chapter={chapter}
        translationId={translationId}
        onBookPress={() => setBookPickerVisible(true)}
        onTranslationPress={() => setTranslationPickerVisible(true)}
      />

      {/* Verse List */}
      {isLoading ? (
        <View style={styles.loadingContainer}>
          <ThemedActivityIndicator size="large" />
        </View>
      ) : (
        <GestureDetector gesture={selectGesture}>
          <View style={styles.flexFill} onLayout={onListLayout}>
            <FlashList
              ref={listRef}
              data={verses ?? []}
              keyExtractor={(item) => String(item.id)}
              renderItem={renderVerse}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListFooterComponent={listFooter}
              onScroll={onListScroll}
              extraData={tintRange}
              // Disabling scroll mid-gesture is what hands the touch to the
              // selection pan — the native scroll view stops tracking.
              scrollEnabled={!selecting}
            />
          </View>
        </GestureDetector>
      )}

      <ChapterNavBar
        bookName={bookName}
        chapter={chapter}
        onPrev={handlePrevChapter}
        onNext={handleNextChapter}
        onSummary={isPro ? handleOpenSummary : undefined}
        summaryTargetRef={summaryTargetRef}
      />

      <BookChapterPicker
        visible={bookPickerVisible}
        translationId={translationId}
        currentBookId={bookId}
        currentChapter={chapter}
        onSelect={handleBookChapterSelect}
        onClose={() => setBookPickerVisible(false)}
      />

      <TranslationPicker
        visible={translationPickerVisible}
        currentId={translationId}
        onSelect={handleTranslationSelect}
        onUpsell={handleTranslationUpsell}
        onClose={() => setTranslationPickerVisible(false)}
      />

      <VerseActionSheet
        visible={selection != null}
        reference={selectionReference}
        currentColor={selectionColor}
        showRemove={selectionHasHighlight}
        onPick={handlePickColor}
        onRemove={handleRemoveHighlight}
        onClose={closeVerseSheet}
        isBookmarked={selectionAllBookmarked}
        onToggleBookmark={handleToggleBookmark}
        hasNote={selectionHasNote}
        onOpenNote={handleOpenNote}
        onExplain={handleOpenExplain}
        onPray={handleOpenPray}
        explainTargetRef={explainTargetRef}
        prayerTargetRef={prayerTargetRef}
      />

      <NoteEditorModal
        key={noteEditorReference}
        visible={noteEditorVisible}
        reference={noteEditorReference}
        initialBody={noteEditorBody}
        hasExistingNote={noteEditorHasExisting}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
        onClose={closeNoteEditor}
      />

      <AiExplainSheet
        visible={explainVisible}
        reference={explainReference}
        promptType={explainMode}
        content={explainContent}
        isLoading={explainLoading}
        error={explainError}
        onClose={closeExplainSheet}
        onSwitchMode={handleToggleExplainMode}
        onRetry={retryExplain}
      />

      <ChapterSummarySheet
        visible={summaryVisible}
        chapterLabel={`${bookName ?? ''} ${chapter}`}
        content={summaryContent}
        isLoading={summaryLoading}
        error={summaryError}
        onClose={closeSummarySheet}
        onRetry={retrySummary}
      />

      <AiPrayerSheet
        visible={prayerVisible}
        reference={prayerReference}
        content={prayerContent}
        isLoading={prayerLoading}
        error={prayerError}
        onClose={closePrayerSheet}
        onRetry={retryPrayer}
      />

      <PlanDayCompleteModal
        visible={planComplete != null}
        title={t(planComplete?.finished ? 'plans.completed.planTitle' : 'plans.completed.dayTitle')}
        body={t(planComplete?.finished ? 'plans.completed.planBody' : 'plans.completed.dayBody')}
        ctaLabel={t('plans.completed.cta')}
        onContinue={handlePlanCompleteContinue}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  flexFill: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContent: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
  },
  verseRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing[2],
  },
  verseNumber: {
    width: 28,
    textAlign: 'right',
    marginRight: theme.spacing[2],
    marginTop: 3,
  },
  verseText: {
    flex: 1,
    fontFamily: theme.typography.reader.families.serif,
    color: theme.colors.semantic.textPrimary,
  },
  // Tint applied to the whole row (behind any pastel highlight) while a verse
  // sits inside the drag/committed selection.
  verseSelected: {
    backgroundColor: theme.colors.semantic.accentSubtle,
    borderRadius: theme.radius.md,
  },
  planFooter: {
    marginTop: theme.spacing[6],
    paddingTop: theme.spacing[4],
    borderTopWidth: 1,
    borderTopColor: theme.colors.semantic.bgTertiary,
  },
}));
