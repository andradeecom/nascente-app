import { Host, Switch as ExpoSwitch } from '@expo/ui';
import { UnistylesRuntime } from 'react-native-unistyles';
import { useThemeStore } from '@/stores/theme';

type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
};

export function Switch({ value, onValueChange, disabled }: SwitchProps) {
  const themeName = useThemeStore((s) => s.theme);
  const { colors } = UnistylesRuntime.getTheme(themeName);

  return (
    <Host matchContents colorScheme={themeName === 'dark' ? 'dark' : 'light'} seedColor={colors.semantic.accent}>
      <ExpoSwitch value={value} onValueChange={onValueChange} disabled={disabled} />
    </Host>
  );
}
