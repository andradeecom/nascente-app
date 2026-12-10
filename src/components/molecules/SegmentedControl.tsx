import { SegmentedControl as ExpoSegmentedControl } from '@expo/ui/community/segmented-control';
import { UnistylesRuntime } from 'react-native-unistyles';
import { hapticSelect } from '@/lib/haptics';
import { useThemeStore } from '@/stores/theme';

export type Segment<T extends string> = {
  key: T;
  label: string;
};

type SegmentedControlProps<T extends string> = {
  segments: Segment<T>[];
  value: T;
  onChange: (key: T) => void;
};

export function SegmentedControl<T extends string>({ segments, value, onChange }: SegmentedControlProps<T>) {
  const themeName = useThemeStore((s) => s.theme);
  const { colors } = UnistylesRuntime.getTheme(themeName);

  const values = segments.map((s) => s.label);
  const selectedIndex = Math.max(
    0,
    segments.findIndex((s) => s.key === value)
  );

  return (
    <ExpoSegmentedControl
      values={values}
      selectedIndex={selectedIndex}
      appearance={themeName === 'dark' ? 'dark' : 'light'}
      tintColor={colors.semantic.accentSubtle}
      onChange={(e) => {
        const index = e.nativeEvent.selectedSegmentIndex;
        const segment = segments[index];
        if (segment && segment.key !== value) {
          hapticSelect();
          onChange(segment.key);
        }
      }}
    />
  );
}
