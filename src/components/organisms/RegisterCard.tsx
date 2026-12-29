import { authStyles as styles } from '@/components/organisms/auth-styles';
import { useMemo, useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import { withUnistyles } from 'react-native-unistyles';
import { useForm, Controller } from 'react-hook-form';
import { standardSchemaResolver } from '@hookform/resolvers/standard-schema';
import { EyeIcon } from 'phosphor-react-native/src/icons/Eye';
import { EyeSlashIcon } from 'phosphor-react-native/src/icons/EyeSlash';
import { Button, Divider, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { InputField, SocialButton } from '@/components/molecules';
import { createRegisterSchema, type RegisterFormData } from '@/schemas/register';
import { useTranslate } from '@/i18n';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { PROVIDERS } from '@/types/providers';

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://nascente.app/terms';
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://nascente.app/privacy';

const ThemedEye = withUnistyles(EyeIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));
const ThemedEyeOff = withUnistyles(EyeSlashIcon, (theme) => ({ color: theme.colors.semantic.textSecondary }));

type RegisterCardProps = {
  onRegister: (data: { email: string; password: string; firstName: string; lastName: string }) => void;
  onRegisterWithGoogle: () => void;
  onRegisterWithApple: () => void;
  isLoading?: boolean;
  needsConfirmation?: boolean;
  submittedEmail?: string;
};

export function RegisterCard({
  onRegister,
  onRegisterWithGoogle,
  onRegisterWithApple,
  isLoading,
  needsConfirmation,
  submittedEmail,
}: RegisterCardProps) {
  const t = useTranslate();
  const schema = useMemo(() => createRegisterSchema(), []);
  const [isPasswordVisible, setIsPasswordVisible] = useState(false);
  const [isConfirmPasswordVisible, setIsConfirmPasswordVisible] = useState(false);

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormData>({
    resolver: standardSchemaResolver(schema),
    defaultValues: { firstName: '', lastName: '', email: '', password: '', confirmPassword: '' },
  });

  const onSubmit = (data: RegisterFormData) => {
    onRegister({ email: data.email, password: data.password, firstName: data.firstName, lastName: data.lastName });
  };

  function eyeIcon(visible: boolean, onToggle: () => void) {
    return (
      <Pressable
        onPress={onToggle}
        style={styles.passwordToggle}
        accessibilityRole="button"
        accessibilityLabel={t(visible ? 'login.hidePassword' : 'login.showPassword')}
      >
        {visible ? <ThemedEyeOff size={20} /> : <ThemedEye size={20} />}
      </Pressable>
    );
  }

  if (needsConfirmation) {
    return (
      <>
        <View style={styles.header}>
          <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.title}>
            {t('register.confirmEmailTitle')}
          </Text>
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
            {t('register.confirmEmailMessage', { email: submittedEmail ?? '' })}
          </Text>
        </View>
      </>
    );
  }

  return (
    <>
      <View style={styles.header}>
        <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.title}>
          {t('register.title')}
        </Text>
        <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
          {t('register.subtitle')}
        </Text>
      </View>

      <View style={styles.form}>
        <View style={styles.nameRow}>
          <View style={styles.nameField}>
            <Controller
              control={control}
              name="firstName"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t('register.firstNameLabel')}
                  placeholder={t('register.firstNamePlaceholder')}
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.firstName?.message}
                />
              )}
            />
          </View>
          <View style={styles.nameField}>
            <Controller
              control={control}
              name="lastName"
              render={({ field: { onChange, onBlur, value } }) => (
                <InputField
                  label={t('register.lastNameLabel')}
                  placeholder={t('register.lastNamePlaceholder')}
                  autoCapitalize="words"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.lastName?.message}
                />
              )}
            />
          </View>
        </View>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t('register.emailLabel')}
              placeholder={t('register.emailPlaceholder')}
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
              label={t('register.passwordLabel')}
              placeholder={t('register.passwordPlaceholder')}
              secureTextEntry={!isPasswordVisible}
              rightIcon={eyeIcon(isPasswordVisible, () => setIsPasswordVisible((prev) => !prev))}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.password?.message}
            />
          )}
        />

        <Controller
          control={control}
          name="confirmPassword"
          render={({ field: { onChange, onBlur, value } }) => (
            <InputField
              label={t('register.confirmPasswordLabel')}
              placeholder={t('register.confirmPasswordPlaceholder')}
              secureTextEntry={!isConfirmPasswordVisible}
              rightIcon={eyeIcon(isConfirmPasswordVisible, () => setIsConfirmPasswordVisible((prev) => !prev))}
              value={value}
              onChangeText={onChange}
              onBlur={onBlur}
              error={errors.confirmPassword?.message}
            />
          )}
        />

        <Button
          label={isLoading ? t('register.signingUp') : t('register.registerButton')}
          variant={BUTTON_VARIANTS.Primary}
          size={BUTTON_SIZES.Large}
          fullWidth
          onPress={() => handleSubmit(onSubmit)()}
          disabled={isLoading}
        />
      </View>

      <View style={styles.footer}>
        <Divider label={t('register.or')} />

        <View style={styles.socialButtons}>
          <SocialButton disabled={isLoading} provider={PROVIDERS.Google} onPress={onRegisterWithGoogle} />
          {Platform.OS === 'ios' && (
            <SocialButton disabled={isLoading} provider={PROVIDERS.Apple} onPress={onRegisterWithApple} />
          )}
        </View>

        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextTertiary} style={styles.legal}>
          {t('register.legalPrefix')}{' '}
          <Text
            variant={TEXT_VARIANTS.Label}
            color={TEXT_COLORS.TextSecondary}
            style={styles.legalLink}
            accessibilityRole="link"
            onPress={() => Linking.openURL(TERMS_URL)}
          >
            {t('register.termsOfService')}
          </Text>{' '}
          {t('register.legalAnd')}{' '}
          <Text
            variant={TEXT_VARIANTS.Label}
            color={TEXT_COLORS.TextSecondary}
            style={styles.legalLink}
            accessibilityRole="link"
            onPress={() => Linking.openURL(PRIVACY_URL)}
          >
            {t('register.privacyPolicy')}
          </Text>
        </Text>
      </View>
    </>
  );
}
