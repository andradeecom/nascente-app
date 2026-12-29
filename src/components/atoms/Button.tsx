import { type ViewStyle } from 'react-native';
import { PressableScale, type CustomPressableProps } from 'pressto';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { useThemeStore } from '@/stores/theme';
import { Text, TEXT_VARIANTS } from './Text';

export enum BUTTON_VARIANTS {
  Primary = 'primary',
  Secondary = 'secondary',
  Ghost = 'ghost',
  Destructive = 'destructive',
  Pro = 'pro',
}
export type ButtonVariant = (typeof BUTTON_VARIANTS)[keyof typeof BUTTON_VARIANTS];

export enum BUTTON_SIZES {
  Small = 'sm',
  Medium = 'md',
  Large = 'lg',
}
export type ButtonSize = (typeof BUTTON_SIZES)[keyof typeof BUTTON_SIZES];

type ButtonProps = CustomPressableProps & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  label: string;
  icon?: React.ReactNode;
  iconPosition?: 'left' | 'right';
  suffix?: React.ReactNode;
  fullWidth?: boolean;
};

function toPlainStyle(input: unknown): ViewStyle {
  if (!input) return {};
  if (Array.isArray(input)) {
    return input.reduce<ViewStyle>((acc, entry) => Object.assign(acc, toPlainStyle(entry)), {});
  }
  if (typeof input !== 'object') return {};
  const out: Record<string, unknown> = {};
  for (const key of Object.keys(input)) {
    if (key.startsWith('unistyles_')) continue;
    const value = (input as Record<string, unknown>)[key];
    if (typeof value === 'function') continue;
    out[key] = value;
  }
  return out as ViewStyle;
}

export function Button({
  variant = BUTTON_VARIANTS.Primary,
  size = BUTTON_SIZES.Medium,
  label,
  icon,
  iconPosition = 'left',
  suffix,
  fullWidth = false,
  style,
  disabled,
  ...rest
}: ButtonProps) {
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  const variantStyle: ViewStyle = {
    primary: { backgroundColor: theme.colors.semantic.accent },
    secondary: {
      backgroundColor: theme.colors.semantic.bgPrimary,
      borderWidth: 1,
      borderColor: theme.colors.semantic.outline,
    },
    ghost: { backgroundColor: 'transparent' },
    destructive: { backgroundColor: theme.colors.semantic.danger },
    pro: {
      backgroundColor: theme.colors.semantic.accentSubtle,
      borderWidth: 1,
      borderStyle: 'dashed' as const,
      borderColor: theme.colors.semantic.accent,
    },
  }[variant];

  const sizeStyle: ViewStyle = {
    sm: { paddingHorizontal: theme.spacing[3], paddingVertical: theme.spacing[1.5], borderRadius: theme.radius.none },
    md: { paddingHorizontal: theme.spacing[4], paddingVertical: theme.spacing[3], borderRadius: theme.radius.none },
    lg: { paddingHorizontal: theme.spacing[6], paddingVertical: theme.spacing[4], borderRadius: theme.radius.none },
  }[size];

  const containerStyle: ViewStyle = {
    minHeight: theme.spacing[12],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: theme.radius.none,
    gap: theme.spacing[2],
    ...sizeStyle,
    ...variantStyle,
    ...(fullWidth && { width: '100%' }),
    ...(disabled && { opacity: 0.5 }),
  };

  const plainStyle = { ...containerStyle, ...toPlainStyle(style) };

  return (
    <PressableScale style={plainStyle} disabled={disabled} {...rest}>
      {iconPosition === 'left' && icon}
      <Text
        variant={size === BUTTON_SIZES.Small ? TEXT_VARIANTS.Label : TEXT_VARIANTS.Callout}
        style={[textVariantStyles.label, textVariantStyles[variant]]}
      >
        {label}
      </Text>
      {suffix}
      {iconPosition === 'right' && icon}
    </PressableScale>
  );
}

const textVariantStyles = StyleSheet.create((theme) => ({
  label: { flexShrink: 1, textAlign: 'center' },
  primary: {
    color: theme.colors.semantic.onAccent,
    fontWeight: theme.font.weights.semibold,
  },
  secondary: {
    color: theme.colors.semantic.textPrimary,
    fontWeight: theme.font.weights.medium,
  },
  ghost: {
    color: theme.colors.semantic.accent,
    fontWeight: theme.font.weights.medium,
  },
  destructive: {
    color: theme.colors.semantic.bgPrimary,
    fontWeight: theme.font.weights.semibold,
  },
  pro: {
    color: theme.colors.semantic.accent,
    fontWeight: theme.font.weights.medium,
  },
}));
