import { Slider as ExpoSlider } from '@expo/ui/community/slider';
import { UnistylesRuntime } from 'react-native-unistyles';
import { useThemeStore } from '@/stores/theme';

type SliderProps = {
  steps: number;
  value: number;
  onChange: (index: number) => void;
};

export function Slider({ steps, value, onChange }: SliderProps) {
  const themeName = useThemeStore((s) => s.theme);
  const { colors } = UnistylesRuntime.getTheme(themeName);

  const maximumValue = Math.max(0, steps - 1);

  return (
    <ExpoSlider
      value={value}
      minimumValue={0}
      maximumValue={maximumValue}
      step={1}
      minimumTrackTintColor={colors.semantic.accent}
      maximumTrackTintColor={colors.semantic.bgTertiary}
      thumbTintColor={colors.semantic.accent}
      style={styles.slider}
      onValueChange={(v) => {
        const index = Math.round(v);
        if (index !== value) onChange(index);
      }}
    />
  );
}

const styles = { slider: { flex: 1 } } as const;
