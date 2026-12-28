import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';

type ActivePlansSectionProps = {
  title: string;
  exploreLabel: string;
  emptyLabel?: string;
  onExplore: () => void;
};

export function ActivePlansSection({ title, exploreLabel, emptyLabel, onExplore }: ActivePlansSectionProps) {
  return (
    <View style={styles.section}>
      <View style={styles.copy}>
        <Text variant={TEXT_VARIANTS.BodyEmphasis}>{title}</Text>
        {emptyLabel && (
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
            {emptyLabel}
          </Text>
        )}
      </View>
      <Button label={exploreLabel} variant={BUTTON_VARIANTS.Secondary} onPress={onExplore} />
    </View>
  );
}

const styles = StyleSheet.create((t) => ({
  section: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: t.spacing[3],
    paddingHorizontal: t.spacing[5],
    paddingVertical: t.spacing[6],
  },
  copy: { flexBasis: t.spacing[36], flexGrow: 1, gap: t.spacing[1] },
}));
