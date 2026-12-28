import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { UnistylesRuntime } from 'react-native-unistyles';
import { GoogleIcon, AppleIcon, Button } from '@/components/atoms';
import { useThemeStore } from '@/stores/theme';
import { useTranslate } from '@/i18n';
import type { TxKeyPath } from '@/i18n';
import { PROVIDERS, Providers } from '@/types/providers';

type SocialButtonProps = {
  onPress: () => void;
  disabled?: boolean;
  provider: Providers;
};

const LABEL_KEYS: Record<Providers, TxKeyPath> = {
  [PROVIDERS.Google]: 'login.continueWithGoogle',
  [PROVIDERS.Apple]: 'login.continueWithApple',
};

export function SocialButton({ provider, ...rest }: SocialButtonProps) {
  const translate = useTranslate();
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  return (
    <Button
      accessibilityRole="button"
      variant={BUTTON_VARIANTS.Secondary}
      label={translate(LABEL_KEYS[provider])}
      icon={
        provider === PROVIDERS.Google ? (
          <GoogleIcon size={theme.spacing[4]} />
        ) : (
          <AppleIcon size={theme.spacing[5]} color={theme.colors.semantic.textPrimary} />
        )
      }
      {...rest}
    />
  );
}
