import { Pressable, View, type ViewStyle } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import type { ActiveReadingPlan } from '@/types/reading-plans';

type ActivePlanCardProps = { plan: ActiveReadingPlan; nextLabel: string; onPress?: () => void };

export function ActivePlanCard({ plan, nextLabel, onPress }: ActivePlanCardProps) {
  const { plan: catalog, progressPercent, nextReadingLabel } = plan;
  const subtitle = nextReadingLabel ? `${nextLabel} · ${nextReadingLabel}` : catalog.description;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <View style={styles.header}>
        <View style={styles.body}>
          <Text style={styles.title}>{catalog.title}</Text>
          {subtitle ? (
            <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
          {progressPercent}%
        </Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${progressPercent}%` } as ViewStyle]} />
      </View>
    </Pressable>
  );
}
const styles = StyleSheet.create((theme) => ({
  row: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  header: { flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing[3] },
  body: { flex: 1, gap: theme.spacing[1] },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
    fontWeight: theme.font.weights.medium,
  },
  track: { height: theme.spacing[1], backgroundColor: theme.colors.semantic.bgTertiary, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: theme.colors.semantic.accent },
}));
