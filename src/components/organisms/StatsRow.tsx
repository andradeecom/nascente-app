import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Text, TEXT_VARIANTS, TEXT_COLORS } from '@/components/atoms';

export function StatsRow({ stats }: { stats: { label: string; value: string }[] }) {
  return (
    <View style={styles.column}>
      {stats.map(({ label, value }, i) => (
        <View key={label} style={[styles.row, i > 0 && styles.divider]}>
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
            {label}
          </Text>
          <Text variant={TEXT_VARIANTS.Title3} style={styles.value}>
            {value}
          </Text>
        </View>
      ))}
    </View>
  );
}
const styles = StyleSheet.create((t) => ({
  column: { flexGrow: 1, flexBasis: '35%', borderLeftColor: t.colors.semantic.bgTertiary, borderLeftWidth: 1 },
  row: {
    flexGrow: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: t.spacing[1],
    paddingHorizontal: t.spacing[4],
    paddingVertical: t.spacing[3.5],
  },
  divider: { borderTopColor: t.colors.semantic.bgTertiary, borderTopWidth: 1 },
  value: { fontFamily: t.typography.reader.families.editorial, fontVariant: ['tabular-nums'] },
}));
