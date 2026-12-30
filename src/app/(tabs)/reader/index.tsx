import { useVerseJumpTarget } from '@/hooks/use-verse-jump';
import { useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ComponentRef } from 'react';
import { AccessibilityInfo, ActivityIndicator, Platform, Pressable, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { FlashList } from '@shopify/flash-list';
import { GestureDetector } from 'react-native-gesture-handler';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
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
import { highlightInk, highlights as HIGHLIGHT_HEX } from '@/theme/colors';
import { typography } from '@/theme/typography';
import { verseInRange } from '@/lib/verse-range';
import { SetTabBarAccessibilityHidden } from '@/navigator/tab-bar-accessibility';
import type { Verse } from '@/types/bible';
import useReaderScreen from './use-reader-screen';
import useVerseDragSelect from './use-verse-drag-select';
import { BUTTON_SIZES } from '@/components/atoms/Button';

const ThemedActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedCheck = withUnistyles(CheckIcon, (theme) => ({ color: theme.colors.semantic.onAccent }));

export default function ReaderScreen() {
  const {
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
    isFinishingPlanDay,
    handleFinishPlanDay,
    planComplete,
    handlePlanCompleteContinue,
    chapterHighlights,
    selection,
    canShare,
    handleShare,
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
  const focused = useIsFocused();
  const setTabBarAccessibilityHidden = useContext(SetTabBarAccessibilityHidden);
  const verseRefs = useRef(new Map<number, ComponentRef<typeof View>>());
  const bookButtonRef = useRef<ComponentRef<typeof View>>(null);
  const verseFocusTarget = useRef<{ verse: number; chapterKey: string } | null>(null);
  const [restoreVerseFocus, setRestoreVerseFocus] = useState(false);
  const [noteModalPresented, setNoteModalPresented] = useState(false);
  const chapterKey = `${translationId}:${bookId}:${chapter}`;
  const hasOtherOverlay =
    bookPickerVisible ||
    translationPickerVisible ||
    noteEditorVisible ||
    noteModalPresented ||
    explainVisible ||
    summaryVisible ||
    prayerVisible ||
    planComplete != null;
  const hasOverlay = selection != null || hasOtherOverlay;

  useLayoutEffect(() => {
    if (!focused || !hasOverlay) return;
    setTabBarAccessibilityHidden(true);
    return () => setTabBarAccessibilityHidden(false);
  }, [focused, hasOverlay, setTabBarAccessibilityHidden]);

  useEffect(() => {
    if (!restoreVerseFocus || hasOverlay || !focused) return;
    const frame = requestAnimationFrame(() => {
      const target = verseFocusTarget.current;
      verseFocusTarget.current = null;
      setRestoreVerseFocus(false);
      if (!target || target.chapterKey !== chapterKey) return;
      const row = verseRefs.current.get(target.verse);
      const focus = row ?? bookButtonRef.current;
      if (focus) AccessibilityInfo.sendAccessibilityEvent(focus, 'focus');
    });
    return () => cancelAnimationFrame(frame);
  }, [chapterKey, focused, hasOverlay, restoreVerseFocus]);

  const startDrag = useCallback(
    (verse: number) => {
      verseFocusTarget.current = { verse, chapterKey };
      handleDragSelectStart(verse);
    },
    [chapterKey, handleDragSelectStart]
  );

  const {
    listRef,
    gesture: selectGesture,
    onScroll: onListScroll,
    onListLayout,
    selecting,
  } = useVerseDragSelect({
    verses,
    onSelectStart: startDrag,
    onSelectUpdate: handleDragSelectUpdate,
    onSelectEnd: handleDragSelectEnd,
  });

  const fontSize = useReaderStore((s) => s.fontSize);
  const readerFont = useReaderStore((s) => s.font);
  const readerFontSize = typography.reader.sizes[fontSize];
  const readerLineHeight = readerFontSize * typography.reader.lineHeightMultipliers[fontSize];

  const jump = useVerseJumpTarget(bookId, chapter, verses);
  const tintRange = dragSelection ?? selection ?? jump.range;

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
              {
                fontFamily: typography.reader.families[readerFont],
                fontSize: readerFontSize,
                lineHeight: readerLineHeight,
              },
              color ? { backgroundColor: HIGHLIGHT_HEX[color], color: highlightInk } : null,
            ]}
          >
            {item.text}
          </Text>
        </>
      );

      return (
        <Pressable
          ref={(row) => {
            if (row) verseRefs.current.set(item.verse, row);
            else verseRefs.current.delete(item.verse);
          }}
          accessibilityRole="button"
          testID={`reader-verse-${item.verse}`}
          accessibilityState={{ selected }}
          onPress={() => {
            verseFocusTarget.current = { verse: item.verse, chapterKey };
            handleVersePress(item.verse);
          }}
          style={[styles.verseRow, selected && styles.verseSelected]}
        >
          {content}
        </Pressable>
      );
    },
    [readerFontSize, readerLineHeight, readerFont, chapterHighlights, chapterKey, handleVersePress, tintRange]
  );

  const listFooter = isPlanDayEnd ? (
    <View style={styles.planFooter}>
      <Button
        size={BUTTON_SIZES.Large}
        fullWidth
        label={t('plans.reading.finishButton')}
        onPress={handleFinishPlanDay}
        disabled={isFinishingPlanDay}
        icon={<ThemedCheck size={18} weight="bold" />}
      />
    </View>
  ) : null;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View
        style={styles.flexFill}
        accessibilityElementsHidden={hasOverlay}
        importantForAccessibility={hasOverlay ? 'no-hide-descendants' : 'auto'}
      >
        <ReaderHeader
          bookName={bookName}
          chapter={chapter}
          translationId={translationId}
          bookButtonRef={bookButtonRef}
          onBookPress={() => setBookPickerVisible(true)}
          onTranslationPress={() => setTranslationPickerVisible(true)}
        />

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ThemedActivityIndicator size="large" />
          </View>
        ) : (
          <GestureDetector gesture={selectGesture}>
            <View style={styles.flexFill} onLayout={onListLayout}>
              <FlashList
                key={`${translationId}:${bookId}:${chapter}:${jump.revision}`}
                initialScrollIndex={jump.initialScrollIndex}
                ref={listRef}
                data={verses ?? []}
                keyExtractor={(item) => String(item.id)}
                renderItem={renderVerse}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
                ListHeaderComponent={
                  bookName ? (
                    <View style={styles.chapterHeading}>
                      <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.chapterTitle}>
                        {bookName}
                      </Text>
                      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
                        {t('reader.chapterNumber', { chapter })}
                      </Text>
                    </View>
                  ) : null
                }
                ListFooterComponent={listFooter}
                onScroll={onListScroll}
                extraData={tintRange}
                scrollEnabled={!selecting}
              />
            </View>
          </GestureDetector>
        )}

        <ChapterNavBar
          canGoPrev={canGoPrev}
          canGoNext={canGoNext}
          summaryLocked={!isPro}
          onPrev={handlePrevChapter}
          onNext={handleNextChapter}
          onSummary={handleOpenSummary}
        />
      </View>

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
        studyLocked={!isAuthenticated}
        aiLocked={!isPro}
        canShare={canShare}
        onShare={handleShare}
        reference={selectionReference}
        currentColor={selectionColor}
        showRemove={selectionHasHighlight}
        onPick={handlePickColor}
        onRemove={handleRemoveHighlight}
        onClose={closeVerseSheet}
        onDismissed={() => setRestoreVerseFocus(true)}
        isBookmarked={selectionAllBookmarked}
        onToggleBookmark={handleToggleBookmark}
        hasNote={selectionHasNote}
        onOpenNote={handleOpenNote}
        onExplain={handleOpenExplain}
        onPray={handleOpenPray}
      />

      <NoteEditorModal
        visible={noteEditorVisible}
        reference={noteEditorReference}
        initialBody={noteEditorBody}
        hasExistingNote={noteEditorHasExisting}
        onSave={handleSaveNote}
        onDelete={handleDeleteNote}
        onClose={closeNoteEditor}
        onShow={Platform.OS === 'ios' ? () => setNoteModalPresented(true) : undefined}
        onDismiss={Platform.OS === 'ios' ? () => setNoteModalPresented(false) : undefined}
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
    backgroundColor: theme.colors.semantic.bgPrimary,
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
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[6],
  },
  chapterHeading: {
    marginBottom: theme.spacing[5],
    paddingBottom: theme.spacing[4],
    gap: theme.spacing[1],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  chapterTitle: {
    fontFamily: theme.typography.reader.families.editorial,
    fontWeight: theme.font.weights.semibold,
  },
  verseRow: {
    flexDirection: 'row',
    marginBottom: theme.spacing[2],
  },
  verseNumber: {
    minWidth: theme.spacing[5],
    textAlign: 'right',
    marginRight: theme.spacing[3],
    marginTop: theme.spacing[1],
    color: theme.colors.semantic.accent,
  },
  verseText: {
    flex: 1,
    fontFamily: theme.typography.reader.families.editorial,
    color: theme.colors.semantic.textPrimary,
  },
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
