import { View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CrownIcon } from 'phosphor-react-native/src/icons/Crown';
import { Text, TEXT_VARIANTS } from './Text';

const ThemedCrown = withUnistyles(CrownIcon, (theme) => ({
  color: theme.colors.warningForeground,
  fill: theme.colors.warningForeground,
}));

type ProBadgeProps = {
  label: string;
};

export function ProBadge({ label }: ProBadgeProps) {
  return (
    <View style={styles.badge}>
      <ThemedCrown size={12} />
      <Text variant={TEXT_VARIANTS.Overline} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[1],
    backgroundColor: theme.colors.semantic.warning,
    borderRadius: theme.radius.full,
    paddingHorizontal: theme.spacing[2],
    paddingVertical: theme.spacing[0.5],
  },
  label: {
    color: theme.colors.warningForeground,
    fontWeight: theme.font.weights.bold,
  },
}));
