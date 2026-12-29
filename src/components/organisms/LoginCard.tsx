import { authStyles as styles } from '@/components/organisms/auth-styles';
import { apiOrigin } from '@/lib/api-config';
import { useMemo, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { withUnistyles } from 'react-native-unistyles';
import { useForm, Controller } from 'react-hook-form';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { Button, Divider, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { InputField, SocialButton } from '@/components/molecules';
import { createLoginSchema, type LoginFormData } from '@/schemas/login';
import { useTranslate } from '@/i18n';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { PROVIDERS } from '@/types/providers';

const ThemedEye = withUnistyles(EyeIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));
const ThemedEyeOff = withUnistyles(EyeSlashIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));

type LoginCardProps = {
  onLogin: (email: string, password: string) => void;
  onLoginWithGoogle: () => void;
  onLoginWithApple: () => void;
  onForgotPassword?: () => void;
  isLoading?: boolean;
};

export function LoginCard({
  onLogin,
  onLoginWithGoogle,
  onLoginWithApple,
  onForgotPassword,
  isLoading,
}: LoginCardProps) {
  const t = useTranslate();
  const schema = useMemo(() => createLoginSchema(), []);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormData>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (data: LoginFormData) => {
    onLogin(data.email, data.password);
  };

  function rightIcon() {
    return (
      <Pressable
        onPress={() => setIsPasswordVisible((prev) => !prev)}
        style={styles.passwordToggle}
        accessibilityRole="button"
        accessibilityLabel={t(isPasswordVisible ? 'login.hidePassword' : 'login.showPassword')}
      >
        {isPasswordVisible ? <ThemedEyeOff size={20} /> : <ThemedEye size={20} />}
      </Pressable>
    );
  }

  return (
    <>
      <View style={styles.header}>
        <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.title}>
          {t('login.title')}
        </Text>
        <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
          {t('login.subtitle')}
        </Text>
      </View>

      <View style={styles.form}>
        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t('login.emailLabel')}
              placeholder={t('login.emailPlaceholder')}
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.email?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="password"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t('login.passwordLabel')}
              rightLabel={onForgotPassword ? t('login.forgotPassword') : undefined}
              onRightLabelPress={onForgotPassword}
              placeholder={t('login.passwordPlaceholder')}
              secureTextEntry={!isPasswordVisible}
              rightIcon={rightIcon()}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        <Button
          label={isLoading ? t('login.signingIn') : t('login.loginButton')}
          variant={BUTTON_VARIANTS.Primary}
          size={BUTTON_SIZES.Large}
          fullWidth
          onPress={() => handleSubmit(onSubmit)()}
          disabled={isLoading}
        />
      </View>

      <View style={styles.footer}>
        {apiOrigin() && (
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
            {t('login.recoveryNotice')}
          </Text>
        )}
        <Divider label={t('login.or')} />
        <View style={styles.socialButtons}>
          <SocialButton disabled={isLoading} provider={PROVIDERS.Google} onPress={onLoginWithGoogle} />
          {Platform.OS === 'ios' && (
            <SocialButton disabled={isLoading} provider={PROVIDERS.Apple} onPress={onLoginWithApple} />
          )}
        </View>
      </View>
    </>
  );
}
