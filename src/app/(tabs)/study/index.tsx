import { useEffect, useRef } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { FlashList, type FlashListRef } from '@shopify/flash-list';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { BookmarkSimpleIcon } from 'phosphor-react-native/src/icons/BookmarkSimple';
import { HighlighterIcon } from 'phosphor-react-native/src/icons/Highlighter';
import { NotePencilIcon } from 'phosphor-react-native/src/icons/NotePencil';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import type { Icon } from 'phosphor-react-native';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { AppModal, type Segment } from '@/components/molecules';
import { ProLockCard, StudyCard, StudyEmptyState } from '@/components/organisms';
import useStudyScreen, { type StudyFilter, type StudyItem } from './use-study-screen';

const EMPTY_ICON: Record<'highlights' | 'notes' | 'bookmarks', Icon> = {
  highlights: HighlighterIcon,
  notes: NotePencilIcon,
  bookmarks: BookmarkSimpleIcon,
};

const ThemedTrash = withUnistyles(TrashIcon, (theme) => ({ color: theme.colors.semantic.danger }));

const ThemedActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));

export default function StudyScreen() {
  const {
    translate,
    isPro,
    filter,
    setFilter,
    items,
    isLoading,
    isError,
    isRefetching,
    refresh,
    clearFilter,
    clearConfirmOpen,
    requestClearAll,
    cancelClearAll,
    confirmClearAll,
    handleUpgrade,
    proRequiresAccount,
    handleOpenReader,
    handleOpenItem,
  } = useStudyScreen();

  const listRef = useRef<FlashListRef<StudyItem>>(null);

  useEffect(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [filter]);

  const segments: Segment<StudyFilter>[] = [
    { key: 'highlights', label: translate('study.filters.highlights') },
    { key: 'notes', label: translate('study.filters.notes') },
    { key: 'bookmarks', label: translate('study.filters.bookmarks') },
  ];

  if (!isPro) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.content}>
          <Text style={styles.title}>{translate('study.title')}</Text>
          <ProLockCard
            icon={NotePencilIcon}
            title={translate('study.proLock.title')}
            description={translate('study.proLock.description')}
            ctaLabel={translate('study.proLock.action')}
            hint={proRequiresAccount ? translate('paywall.requiresAccount') : undefined}
            onPress={handleUpgrade}
          />
        </View>
      </SafeAreaView>
    );
  }

  const emptyFilter = filter === 'all' ? 'highlights' : filter;

  const listEmpty = isLoading ? (
    <View style={styles.centered}>
      <ThemedActivityIndicator size="large" />
    </View>
  ) : isError ? (
    <View style={styles.centered}>
      <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
        {translate('study.loadError')}
      </Text>
    </View>
  ) : (
    <StudyEmptyState
      icon={EMPTY_ICON[emptyFilter]}
      title={translate(`study.empty.${emptyFilter}.title`)}
      description={translate(`study.empty.${emptyFilter}.description`)}
      ctaLabel={translate(`study.empty.${emptyFilter}.action`)}
      onPress={handleOpenReader}
    />
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>{translate('study.title')}</Text>
        <View style={styles.segments}>
          {segments.map((segment) => (
            <Pressable
              key={segment.key}
              style={[styles.segment, filter === segment.key && styles.segmentSelected]}
              onPress={() => setFilter(segment.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: filter === segment.key }}
            >
              <Text
                variant={TEXT_VARIANTS.Label}
                style={filter === segment.key ? styles.selectedLabel : styles.segmentLabel}
              >
                {segment.label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
      <FlashList<StudyItem>
        ref={listRef}
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => <StudyCard item={item} onPress={() => handleOpenItem(item)} />}
        ListEmptyComponent={listEmpty}
        ListFooterComponent={
          clearFilter ? (
            <View style={styles.footer}>
              <Button
                variant={BUTTON_VARIANTS.Ghost}
                size={BUTTON_SIZES.Small}
                label={translate(`study.clearAll.action.${clearFilter}`)}
                icon={<ThemedTrash size={16} />}
                onPress={requestClearAll}
              />
            </View>
          ) : null
        }
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onRefresh={refresh}
        refreshing={isRefetching}
      />

      <AppModal visible={clearConfirmOpen && clearFilter != null} onClose={cancelClearAll}>
        {clearFilter ? (
          <View style={styles.confirm}>
            <Text variant={TEXT_VARIANTS.Title3} style={styles.confirmText}>
              {translate(`study.clearAll.title.${clearFilter}`)}
            </Text>
            <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.confirmText}>
              {translate(`study.clearAll.message.${clearFilter}`)}
            </Text>
            <Button
              variant={BUTTON_VARIANTS.Destructive}
              label={translate('study.clearAll.confirm')}
              onPress={confirmClearAll}
              fullWidth
              style={styles.confirmButton}
            />
            <Button
              variant={BUTTON_VARIANTS.Ghost}
              label={translate('study.clearAll.cancel')}
              onPress={cancelClearAll}
              fullWidth
            />
          </View>
        ) : null}
      </AppModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  header: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[6],
    paddingBottom: theme.spacing[5],
    gap: theme.spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  footer: {
    marginTop: theme.spacing[6],
    alignItems: 'center',
  },
  content: {
    padding: theme.spacing[5],
    gap: theme.spacing[6],
  },
  listContent: {
    paddingBottom: theme.spacing[24],
  },
  centered: {
    alignItems: 'center',
  },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title1,
    lineHeight: theme.font.lineHeights.title1,
    fontWeight: theme.font.weights.medium,
  },
  segments: {
    flexDirection: 'row',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  segment: {
    flex: 1,
    minHeight: theme.spacing[12],
    justifyContent: 'center',
    alignItems: 'center',
    padding: theme.spacing[1],
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  segmentSelected: { backgroundColor: theme.colors.semantic.textPrimary },
  segmentLabel: { textAlign: 'center', color: theme.colors.semantic.textSecondary },
  selectedLabel: { textAlign: 'center', color: theme.colors.semantic.bgPrimary },
  confirm: {
    gap: theme.spacing[3],
  },
  confirmText: {
    textAlign: 'center',
  },
  confirmButton: {
    marginTop: theme.spacing[2],
  },
}));
