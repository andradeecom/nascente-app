import { Pressable, View, type TextInputProps } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Input, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';

type InputFieldProps = TextInputProps & {
  label: string;
  rightLabel?: string;
  onRightLabelPress?: () => void;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  error?: string;
};

export function InputField({
  label,
  rightLabel,
  onRightLabelPress,
  leftIcon,
  rightIcon,
  error,
  ...inputProps
}: InputFieldProps) {
  return (
    <View style={styles.container}>
      <View style={styles.labelRow}>
        <Text variant={TEXT_VARIANTS.Label}>{label}</Text>
        {rightLabel && (
          <Pressable accessibilityRole="button" hitSlop={14} onPress={onRightLabelPress}>
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
              {rightLabel}
            </Text>
          </Pressable>
        )}
      </View>
      <Input leftIcon={leftIcon} rightIcon={rightIcon} error={!!error} {...inputProps} />
      {error && (
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.Danger}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    gap: theme.spacing[2],
  },
  labelRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[2],
    justifyContent: 'space-between',
    alignItems: 'center',
  },
}));
