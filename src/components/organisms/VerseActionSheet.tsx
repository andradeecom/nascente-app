import { useCallback, useRef } from 'react';
import type { ComponentProps, ComponentRef } from 'react';
import { AccessibilityInfo, Pressable, useWindowDimensions, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StyleSheet, UnistylesRuntime, withUnistyles } from 'react-native-unistyles';
import {
  BottomSheetModal,
  BottomSheetBackdrop,
  BottomSheetHandle,
  BottomSheetScrollView,
  type BottomSheetBackdropProps,
} from '@gorhom/bottom-sheet';
import { BookmarkSimpleIcon } from 'phosphor-react-native/src/icons/BookmarkSimple';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey';
import { NotePencilIcon } from 'phosphor-react-native/src/icons/NotePencil';
import { TrashIcon } from 'phosphor-react-native/src/icons/Trash';
import { AiActionIcon, ShareActionIcon } from '@/components/atoms/action-icons';
import { Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { Button, BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';
import { useReaderSheet } from '@/hooks/use-reader-sheet';
import { useThemeStore } from '@/stores/theme';
import { highlightInk, highlights as HIGHLIGHT_HEX } from '@/theme/colors';
import { HIGHLIGHT_COLORS, type HighlightColor } from '@/types/study';

const UniBookmark = withUnistyles(BookmarkSimpleIcon, (theme) => ({ color: theme.colors.semantic.textPrimary }));
const UniSavedBookmark = withUnistyles(BookmarkSimpleIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const UniNote = withUnistyles(NotePencilIcon, (theme) => ({ color: theme.colors.semantic.textPrimary }));
const UniAi = withUnistyles(AiActionIcon, (theme) => ({ color: theme.colors.semantic.textPrimary }));
const UniTrash = withUnistyles(TrashIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const UniLock = withUnistyles(LockKeyIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const UniShare = withUnistyles(ShareActionIcon, (theme) => ({ color: theme.colors.semantic.onAccent }));

function VerseSheetHandle(props: ComponentProps<typeof BottomSheetHandle>) {
  return <BottomSheetHandle {...props} accessible={false} accessibilityLabel={null} accessibilityRole={null} />;
}

type Props = {
  visible: boolean;
  studyLocked: boolean;
  aiLocked: boolean;
  canShare: boolean;
  onShare: () => void;
  reference: string;
  currentColor: HighlightColor | null;
  showRemove: boolean;
  onPick: (color: HighlightColor) => void;
  onRemove: () => void;
  onClose: () => void;
  onDismissed: () => void;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  hasNote: boolean;
  onOpenNote: () => void;
  onExplain: () => void;
  onPray: () => void;
};

export function VerseActionSheet({
  visible,
  studyLocked,
  aiLocked,
  canShare,
  onShare,
  reference,
  currentColor,
  showRemove,
  onPick,
  onRemove,
  onClose,
  onDismissed,
  isBookmarked,
  onToggleBookmark,
  hasNote,
  onOpenNote,
  onExplain,
  onPray,
}: Props) {
  const t = useTranslate();
  const titleRef = useRef<ComponentRef<typeof View>>(null);
  const { sheetRef, dismiss, onChange, onDismiss } = useReaderSheet(visible, handleDismiss, focusTitle);
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const themeName = useThemeStore((s) => s.theme);
  const { colors, radius, spacing } = UnistylesRuntime.getTheme(themeName);
  const sheetBackground = {
    backgroundColor: colors.semantic.bgPrimary,
    borderTopLeftRadius: radius.none,
    borderTopRightRadius: radius.none,
  };
  const handleIndicator = { backgroundColor: colors.semantic.outline, width: spacing[9] };

  function focusTitle() {
    if (titleRef.current) AccessibilityInfo.sendAccessibilityEvent(titleRef.current, 'focus');
  }

  function handleDismiss() {
    if (visible) onClose();
    onDismissed();
  }

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        accessible={false}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        pressBehavior="close"
      />
    ),
    []
  );

  const actions = [
    {
      key: 'note',
      onPress: onOpenNote,
      label: t(hasNote ? 'study.editNote' : 'study.addNote'),
      icon: <UniNote size={20} />,
    },
    {
      key: 'bookmark',
      onPress: onToggleBookmark,
      label: t(isBookmarked ? 'study.removeBookmark' : 'study.addBookmark'),
      icon: isBookmarked ? <UniSavedBookmark size={20} weight="fill" /> : <UniBookmark size={20} />,
    },
    { key: 'explain', onPress: onExplain, label: t('ai.explain.action'), icon: <UniAi size={20} /> },
    { key: 'prayer', onPress: onPray, label: t('ai.prayer.action'), icon: <UniAi size={20} /> },
  ];
  const proLabel = (
    <View style={styles.proLabel} accessible={false}>
      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
        (
      </Text>
      <UniLock size={14} />
      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
        Pro)
      </Text>
    </View>
  );

  const accountLabel = (
    <View style={styles.proLabel} accessible={false}>
      <UniLock size={14} />
      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
        {t('study.accountRequired')}
      </Text>
    </View>
  );

  return (
    <BottomSheetModal
      ref={sheetRef}
      stackBehavior="push"
      accessible={false}
      accessibilityLabel={null}
      accessibilityRole={null}
      topInset={insets.top}
      maxDynamicContentSize={height * 0.8}
      enablePanDownToClose
      enableDynamicSizing
      onChange={onChange}
      onDismiss={onDismiss}
      backdropComponent={renderBackdrop}
      backgroundStyle={sheetBackground}
      handleComponent={VerseSheetHandle}
      handleIndicatorStyle={handleIndicator}
    >
      <View
        accessibilityViewIsModal={visible}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
      >
        <BottomSheetScrollView
          contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, spacing[4]) }}
          showsVerticalScrollIndicator
        >
          <View style={styles.header}>
            <View
              accessible
              ref={titleRef}
              accessibilityRole="header"
              accessibilityLabel={reference}
              style={styles.reference}
            >
              <Text variant={TEXT_VARIANTS.Title1} style={styles.referenceText}>
                {reference}
              </Text>
            </View>
            <Button
              variant={BUTTON_VARIANTS.Ghost}
              size={BUTTON_SIZES.Small}
              accessibilityRole="button"
              label={t('reader.close')}
              onPress={dismiss}
            />
          </View>
          <View style={styles.highlight}>
            <View style={styles.highlightHeading}>
              <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
                {currentColor
                  ? t('study.selectedHighlight', { color: t(`study.highlightColors.${currentColor}`) })
                  : t('study.highlightVerse')}
              </Text>
              {studyLocked && accountLabel}
            </View>
            <View style={styles.swatches}>
              {HIGHLIGHT_COLORS.map((color) => (
                <Pressable
                  key={color}
                  onPress={() => onPick(color)}
                  style={styles.swatchButton}
                  accessibilityRole="button"
                  accessibilityLabel={t(`study.highlightColors.${color}`)}
                  accessibilityState={{ selected: currentColor === color }}
                  accessibilityHint={studyLocked ? t('study.accountRequired') : undefined}
                >
                  <View style={[styles.swatch, { backgroundColor: HIGHLIGHT_HEX[color] }]}>
                    {currentColor === color && <CheckIcon size={18} color={highlightInk} weight="bold" />}
                  </View>
                </Pressable>
              ))}
            </View>
            {showRemove && (
              <Button
                variant={BUTTON_VARIANTS.Ghost}
                size={BUTTON_SIZES.Small}
                accessibilityRole="button"
                label={t('study.removeHighlight')}
                icon={<UniTrash size={18} />}
                onPress={onRemove}
                style={styles.remove}
              />
            )}
          </View>
          <View style={styles.actions}>
            {actions.map((action) => {
              const isAi = action.key === 'explain' || action.key === 'prayer';
              const locked = isAi ? aiLocked : studyLocked;
              const hint = t(isAi ? 'study.proRequired' : 'study.accountRequired');
              return (
                <Button
                  key={action.key}
                  onPress={action.onPress}
                  label={action.label}
                  icon={action.icon}
                  suffix={locked ? (isAi ? proLabel : accountLabel) : undefined}
                  accessibilityLabel={locked ? `${action.label}, ${hint}` : action.label}
                  accessibilityRole="button"
                  accessibilityHint={locked ? hint : undefined}
                  variant={BUTTON_VARIANTS.Secondary}
                  size={BUTTON_SIZES.Medium}
                  style={styles.action}
                />
              );
            })}
          </View>
          <View style={styles.share}>
            <Button
              onPress={onShare}
              icon={<UniShare size={20} />}
              label={t('verseShare.share')}
              accessibilityRole="button"
              accessibilityState={{ disabled: !canShare }}
              accessibilityHint={!canShare ? t('study.shareHint') : undefined}
              disabled={!canShare}
              fullWidth
            />
            {!canShare && (
              <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
                {t('study.shareHint')}
              </Text>
            )}
          </View>
        </BottomSheetScrollView>
      </View>
    </BottomSheetModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: theme.spacing[5],
    paddingRight: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  reference: { flex: 1, paddingVertical: theme.spacing[2] },
  referenceText: { fontFamily: theme.typography.reader.families.editorial },
  highlight: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[3],
    gap: theme.spacing[1],
  },
  swatches: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: theme.spacing[1],
  },
  swatchButton: {
    width: theme.spacing[12],
    height: theme.spacing[12],
    alignItems: 'center',
    justifyContent: 'center',
  },
  swatch: {
    width: theme.spacing[8],
    height: theme.spacing[8],
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  remove: { alignSelf: 'flex-start', paddingHorizontal: theme.spacing[0] },
  actions: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.colors.semantic.bgTertiary },
  action: {
    justifyContent: 'flex-start',
    borderWidth: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
    paddingHorizontal: theme.spacing[5],
  },
  highlightHeading: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: theme.spacing[2] },
  proLabel: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[0.5] },
  share: { paddingHorizontal: theme.spacing[5], paddingVertical: theme.spacing[4], gap: theme.spacing[2] },
}));
