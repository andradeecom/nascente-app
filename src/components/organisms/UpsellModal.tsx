import { View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { LockKeyIcon } from 'phosphor-react-native/src/icons/LockKey';
import type { Icon } from 'phosphor-react-native';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { AppModal } from '@/components/molecules';
import { useThemeStore } from '@/stores/theme';
import { BUTTON_VARIANTS } from '../atoms/Button';

type UpsellModalProps = {
  visible: boolean;
  title: string;
  description: string;
  ctaLabel: string;
  onCta: () => void;
  onClose: () => void;
  icon?: Icon;
};

export function UpsellModal({
  visible,
  title,
  description,
  ctaLabel,
  onCta,
  onClose,
  icon: Icon = LockKeyIcon,
}: UpsellModalProps) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  return (
    <AppModal visible={visible} onClose={onClose}>
      <View style={styles.content}>
        <View style={styles.iconBadge}>
          <Icon size={26} color={theme.colors.semantic.accent} />
        </View>
        <Text variant={TEXT_VARIANTS.Title3} style={styles.title}>
          {title}
        </Text>
        <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.description}>
          {description}
        </Text>
        <Button variant={BUTTON_VARIANTS.Pro} label={ctaLabel} onPress={onCta} fullWidth style={styles.cta} />
      </View>
    </AppModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  content: {
    alignItems: 'center',
    gap: theme.spacing[2],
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
  },
}));
