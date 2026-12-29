import { Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import type { SuggestedReadingPlan } from '@/types/reading-plans';

type SuggestedPlanCardProps = {
  plan: SuggestedReadingPlan;
  meta: string;
  startLabel: string;
  onStart?: () => void;
  onPress?: () => void;
  loading?: boolean;
};
export function SuggestedPlanCard({ plan, meta, startLabel, onStart, onPress, loading }: SuggestedPlanCardProps) {
  return (
    <View style={styles.row}>
      <Pressable onPress={onPress} style={styles.body} accessibilityRole="button">
        <Text style={styles.title}>{plan.title}</Text>
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
          {meta}
        </Text>
      </Pressable>
      <Button
        variant={BUTTON_VARIANTS.Secondary}
        size={BUTTON_SIZES.Small}
        label={startLabel}
        onPress={onStart}
        disabled={loading}
      />
    </View>
  );
}
const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  body: { flex: 1, gap: theme.spacing[1] },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
    fontWeight: theme.font.weights.medium,
  },
}));
