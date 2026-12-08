import { Pressable, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react-native';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';

const ThemedChevronLeft = withUnistyles(ChevronLeft, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedChevronRight = withUnistyles(ChevronRight, (theme) => ({ color: theme.colors.semantic.accent }));
const ThemedSparkles = withUnistyles(Sparkles, (theme) => ({ color: theme.colors.semantic.textSecondary }));

type ChapterNavBarProps = {
  bookName: string | undefined;
  chapter: number;
  onPrev: () => void;
  onNext: () => void;
  onSummary?: () => void;
  /** Ref to the summary button wrapper, for the first-time AI tour spotlight (see `reader/use-reader-screen.ts`). */
  summaryTargetRef?: React.RefObject<React.ComponentRef<typeof View> | null>;
};

export function ChapterNavBar({ bookName, chapter, onPrev, onNext, onSummary, summaryTargetRef }: ChapterNavBarProps) {
  const translate = useTranslate();

  return (
    <View style={styles.navBar}>
      <Pressable onPress={onPrev} style={styles.navButton} hitSlop={8}>
        <ThemedChevronLeft size={22} />
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
          {translate('reader.prev')}
        </Text>
      </Pressable>

      {onSummary ? (
        <View ref={summaryTargetRef}>
          <Button
            onPress={onSummary}
            label={`${bookName} ${chapter}`}
            icon={<ThemedSparkles size={16} strokeWidth={1.5} />}
            iconPosition="right"
            variant={BUTTON_VARIANTS.Ghost}
            size={BUTTON_SIZES.Medium}
          />
        </View>
      ) : (
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
          {bookName} {chapter}
        </Text>
      )}

      <Pressable onPress={onNext} style={styles.navButton} hitSlop={8}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
          {translate('reader.next')}
        </Text>
        <ThemedChevronRight size={22} strokeWidth={1.5} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing[4],
    paddingVertical: theme.spacing[6],
    borderTopWidth: 1,
    borderTopColor: theme.colors.semantic.bgTertiary,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[1],
  },
}));
