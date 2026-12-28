import { useForgotPasswordScreen } from '@/hooks/use-forgot-password-screen';
import { useTranslate } from '@/i18n';
import { AuthScreen, ForgotPasswordCard } from '@/components/organisms';
export default function OnboardingForgotPasswordScreen() {
  const t = useTranslate();
  const { handleSubmit, isLoading, isSubmitted, submittedEmail } = useForgotPasswordScreen();
  return (
    <AuthScreen link={{ label: t('forgotPassword.backToLogin'), href: '/onboarding/account/login' }}>
      <ForgotPasswordCard
        onSubmit={handleSubmit}
        isSubmitted={isSubmitted}
        submittedEmail={submittedEmail ?? undefined}
        isLoading={isLoading}
      />
    </AuthScreen>
  );
}
