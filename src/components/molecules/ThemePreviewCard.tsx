import { View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { PressableScale } from 'pressto';
import { Text, TEXT_VARIANTS } from '@/components/atoms';
import { colors } from '@/theme/colors';
import { useThemeStore, type ThemeName } from '@/stores/theme';

type ThemePreviewCardProps = {
  name: ThemeName;
  label: string;
  selected: boolean;
  onSelect: () => void;
};

export function ThemePreviewCard({ name, label, selected, onSelect }: ThemePreviewCardProps) {
  const palette = colors[name].semantic;

  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);
  const cardStyle = {
    flex: 1,
    padding: theme.spacing[2],
    borderRadius: theme.radius.xl,
    borderWidth: 1.5,
    borderColor: selected ? theme.colors.semantic.accent : theme.colors.semantic.bgTertiary,
    backgroundColor: selected ? theme.colors.semantic.accentSubtle : theme.colors.semantic.bgPrimary,
    gap: theme.spacing[2],
  };

  return (
    <PressableScale style={cardStyle} onPress={onSelect} accessibilityRole="radio" accessibilityState={{ selected }}>
      <View style={[styles.swatch, { backgroundColor: palette.bgPrimary }]}>
        <View style={[styles.line, styles.lineLong, { backgroundColor: palette.textPrimary }]} />
        <View style={[styles.line, styles.lineShort, { backgroundColor: palette.textTertiary }]} />
      </View>
      <Text variant={TEXT_VARIANTS.Caption} style={styles.label}>
        {label}
      </Text>
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  swatch: {
    height: 64,
    borderRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
    paddingHorizontal: theme.spacing[3],
    justifyContent: 'center',
    gap: theme.spacing[2],
  },
  line: {
    height: 4,
    borderRadius: theme.radius.full,
  },
  lineLong: {
    width: '70%',
  },
  lineShort: {
    width: '45%',
  },
  label: {
    textAlign: 'center',
    fontWeight: theme.font.weights.semibold,
  },
}));
