import { useLoginScreen } from '@/hooks/use-login-screen';
import { useTranslate } from '@/i18n';
import { AuthScreen, LoginCard, LoginFooter } from '@/components/organisms';
import { Button } from '@/components/atoms';
import { BUTTON_VARIANTS, BUTTON_SIZES } from '@/components/atoms/Button';
export default function LoginScreen() {
  const t = useTranslate();
  const { handleLogin, handleGoogleLogin, handleAppleLogin, handleForgotPassword, mockLogin, isLoading } =
    useLoginScreen();
  return (
    <AuthScreen
      headerLink={{ label: t('login.signUp'), href: '/register' }}
      footer={
        <>
          <LoginFooter />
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
