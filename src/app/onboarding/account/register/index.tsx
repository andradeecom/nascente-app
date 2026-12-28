import { useRegisterScreen } from '@/hooks/use-register-screen';
import { useTranslate } from '@/i18n';
import { AuthScreen, RegisterCard } from '@/components/organisms';
export default function OnboardingRegisterScreen() {
  const t = useTranslate();
  const {
    handleRegister,
    handleGoogleRegister,
    handleAppleRegister,
    isLoading,
    needsConfirmation,
    submittedEmail,
    exitAuth,
  } = useRegisterScreen();
  return (
    <AuthScreen headerLink={{ label: t('register.signIn'), href: '/onboarding/account/login' }} onGuest={exitAuth}>
      <RegisterCard
        onRegister={handleRegister}
        onRegisterWithGoogle={handleGoogleRegister}
        onRegisterWithApple={handleAppleRegister}
        needsConfirmation={needsConfirmation}
        submittedEmail={submittedEmail ?? undefined}
        isLoading={isLoading}
      />
    </AuthScreen>
  );
}
