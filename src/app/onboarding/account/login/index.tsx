import useOnboardingLoginScreen from './use-onboarding-login-screen';
import { useTranslate } from '@/i18n';
import { AuthScreen, LoginCard } from '@/components/organisms';
import { Button } from '@/components/atoms';
import { BUTTON_VARIANTS, BUTTON_SIZES } from '@/components/atoms/Button';
export default function OnboardingLoginScreen() {
  const t = useTranslate();
  const {
    handleLogin,
    handleRegisterPress,
    handleGoogleLogin,
    handleAppleLogin,
    handleForgotPassword,
    mockLogin,
    isLoading,
    exitAuth,
  } = useOnboardingLoginScreen();
  return (
    <AuthScreen
      headerLink={{ label: t('login.signUp'), href: '/onboarding/account/register', onPress: handleRegisterPress }}
      footer={
        <>
          {__DEV__ && (
            <Button
              label="[DEV] Skip login with mock user"
              variant={BUTTON_VARIANTS.Ghost}
              size={BUTTON_SIZES.Small}
              fullWidth
              onPress={mockLogin}
            />
          )}
        </>
      }
      onGuest={exitAuth}
    >
      <LoginCard
        onLogin={handleLogin}
        onLoginWithGoogle={handleGoogleLogin}
        onLoginWithApple={handleAppleLogin}
        onForgotPassword={handleForgotPassword}
        isLoading={isLoading}
      />
    </AuthScreen>
  );
}
