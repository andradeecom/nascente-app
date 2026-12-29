import { Pressable, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

type SwitchProps = {
  value: boolean;
  onValueChange: (value: boolean) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
};

export function Switch({ value, onValueChange, disabled, accessibilityLabel }: SwitchProps) {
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
      <View style={[styles.thumb, value && styles.thumbOn]} />
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  track: {
    width: theme.spacing[12],
    height: theme.spacing[7],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.outline,
    backgroundColor: theme.colors.semantic.bgSecondary,
    padding: theme.spacing[0.5],
    justifyContent: 'center',
    borderRadius: theme.radius.full,
  },
  trackOn: { backgroundColor: theme.colors.semantic.accent, borderColor: theme.colors.semantic.accent },
  thumb: {
    width: theme.spacing[5],
    height: theme.spacing[5],
    backgroundColor: theme.colors.semantic.textSecondary,
    borderRadius: theme.radius.full,
  },
  thumbOn: { alignSelf: 'flex-end', backgroundColor: theme.colors.semantic.onAccent, borderRadius: theme.radius.full },
  disabled: { opacity: theme.opacity[40] },
}));
