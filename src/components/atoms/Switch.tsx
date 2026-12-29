import { useEffect } from 'react';
import { Pressable } from 'react-native';
import Animated, {
  interpolateColor,
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { useThemeStore } from '@/stores/theme';

type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function Switch({ value, onValueChange, disabled, accessibilityLabel }: SwitchProps) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);
  const progress = useSharedValue(value ? 1 : 0);
  const thumbDistance = theme.spacing[12] - theme.spacing[5] - 2 * (theme.spacing[0.5] + StyleSheet.hairlineWidth);
  const offTrackColor = theme.colors.semantic.bgSecondary;
  const onTrackColor = theme.colors.semantic.accent;
  const offColor = theme.colors.semantic.textSecondary;
  const onColor = theme.colors.semantic.onAccent;

  useEffect(() => {
    progress.value = withTiming(value ? 1 : 0, { duration: 180, reduceMotion: ReduceMotion.System });
  }, [progress, value]);

  const motion = useAnimatedStyle(() => ({
    transform: [{ translateX: progress.value * thumbDistance }],
    backgroundColor: interpolateColor(progress.value, [0, 1], [offColor, onColor]),
  }));
  const trackMotion = useAnimatedStyle(() => ({
    backgroundColor: interpolateColor(progress.value, [0, 1], [offTrackColor, onTrackColor]),
  }));
  const trackFill = {
    position: 'absolute' as const,
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    borderRadius: theme.radius.full,
  };
  const thumbStyle = { width: theme.spacing[5], height: theme.spacing[5], borderRadius: theme.radius.full };

  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      hitSlop={8}
      style={[styles.track, value && styles.trackOn, disabled && styles.disabled]}
    >
      <Animated.View pointerEvents="none" style={[trackFill, trackMotion]} />
      <Animated.View style={[thumbStyle, motion]} />
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  track: {
    width: theme.spacing[12],
    height: theme.spacing[7],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.outline,
    padding: theme.spacing[0.5],
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  trackOn: { borderColor: theme.colors.semantic.accent },
  disabled: { opacity: theme.opacity[40] },
}));
