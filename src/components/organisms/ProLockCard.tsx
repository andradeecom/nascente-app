import { View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey';
import type { Icon } from 'phosphor-react-native';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { PressableCard } from '@/components/molecules';
import { useThemeStore } from '@/stores/theme';
import { BUTTON_VARIANTS } from '../atoms/Button';

type ProLockCardProps = {
  compact?: boolean;
  icon?: Icon;
  title: string;
  description: string;
  ctaLabel: string;
  hint?: string;
  onPress: () => void;
};

export function ProLockCard({
  compact,
  icon: Icon = LockKeyIcon,
  title,
  description,
  ctaLabel,
  hint,
  onPress,
}: ProLockCardProps) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  if (compact)
    return (
      <View style={styles.strip}>
        <View style={styles.copy}>
          <Text variant={TEXT_VARIANTS.BodyEmphasis}>{title}</Text>
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
            {hint ?? description}
          </Text>
        </View>
        <Button variant={BUTTON_VARIANTS.Secondary} label={ctaLabel} onPress={onPress} />
      </View>
    );
  return (
    <PressableCard style={styles.card} onPress={onPress} accessibilityRole="button">
      <View style={styles.iconBadge}>
        <Icon size={26} color={theme.colors.semantic.accent} />
      </View>
      <Text variant={TEXT_VARIANTS.Title3} style={styles.title}>
        {title}
      </Text>
      <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.description}>
        {description}
      </Text>
      <Button variant={BUTTON_VARIANTS.Pro} label={ctaLabel} onPress={onPress} fullWidth style={styles.cta} />
      {hint ? (
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary} style={styles.hint}>
          {hint}
        </Text>
      ) : null}
    </PressableCard>
  );
}

const styles = StyleSheet.create((theme) => ({
  strip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: theme.spacing[3],
    padding: theme.spacing[5],
  },
  copy: { flexGrow: 1, flexBasis: theme.spacing[36], gap: theme.spacing[1] },
  card: {
    alignItems: 'center',
    padding: theme.spacing[6],
  },
  iconBadge: {
    width: 64,
    height: 64,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: theme.spacing[2],
  },
  title: {
    textAlign: 'center',
  },
  description: {
    textAlign: 'center',
  },
  cta: {
    marginTop: theme.spacing[4],
    alignSelf: 'stretch',
  },
  hint: {
    marginTop: theme.spacing[2],
    textAlign: 'center',
  },
}));
