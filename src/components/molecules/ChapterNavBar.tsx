import { View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { CaretRightIcon } from 'phosphor-react-native/src/icons/CaretRight';
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey';
import { AiActionIcon } from '@/components/atoms/action-icons';
import { Button, BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';

const ThemedCaretLeft = withUnistyles(CaretLeftIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedCaretRight = withUnistyles(CaretRightIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedAi = withUnistyles(AiActionIcon, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedLock = withUnistyles(LockKeyIcon, (theme) => ({ color: theme.colors.semantic.accent }));

type ChapterNavBarProps = {
  canGoPrev: boolean;
  canGoNext: boolean;
  summaryLocked: boolean;
  onPrev: () => void;
  onNext: () => void;
  onSummary: () => void;
};

export function ChapterNavBar({ canGoPrev, canGoNext, summaryLocked, onPrev, onNext, onSummary }: ChapterNavBarProps) {
  const t = useTranslate();

  return (
    <View style={styles.navBar}>
      <Button
        label={t('reader.prev')}
        accessibilityLabel={t('reader.previousChapter')}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canGoPrev }}
        disabled={!canGoPrev}
        onPress={onPrev}
        icon={<ThemedCaretLeft size={16} />}
        size={BUTTON_SIZES.Small}
        variant={BUTTON_VARIANTS.Ghost}
        style={styles.navigation}
      />
      <Button
        label={t(summaryLocked ? 'reader.proAiSummary' : 'reader.aiSummary')}
        accessibilityRole="button"
        accessibilityHint={summaryLocked ? t('study.proRequired') : undefined}
        onPress={onSummary}
        icon={summaryLocked ? <ThemedLock size={14} /> : <ThemedAi size={14} />}
        size={BUTTON_SIZES.Small}
        variant={BUTTON_VARIANTS.Ghost}
        style={styles.summary}
      />
      <Button
        label={t('reader.next')}
        accessibilityLabel={t('reader.nextChapter')}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canGoNext }}
        disabled={!canGoNext}
        onPress={onNext}
        icon={<ThemedCaretRight size={16} />}
        iconPosition="right"
        size={BUTTON_SIZES.Small}
        variant={BUTTON_VARIANTS.Ghost}
        style={styles.navigation}
      />
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  navBar: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: theme.spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.semantic.bgTertiary,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  navigation: {
    flex: 1,
    paddingHorizontal: theme.spacing[1],
    gap: theme.spacing[1],
  },
  summary: {
    flex: 1.4,
    paddingHorizontal: theme.spacing[1],
    gap: theme.spacing[1],
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
}));
