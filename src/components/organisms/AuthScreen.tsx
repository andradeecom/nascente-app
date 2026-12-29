import { useAuthExit } from '@/hooks/use-auth-exit';
import { useAuthStore } from '@/stores/auth';
import { useNetInfo } from '@react-native-community/netinfo';
import type { ReactNode } from 'react';
import { Link, useCanGoBack, useRouter, type Href } from 'expo-router';
import { StyleSheet } from 'react-native-unistyles';
import { Button, SafeAreaView, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { KeyboardAwareScreen, OnboardingStepHeader } from '@/components/molecules';
import { useTranslate } from '@/i18n';

type Props = {
  children: ReactNode;
  footer?: ReactNode;
  link?: { href: Href; label: string };
  headerLink?: { href: Href; label: string; onPress?: () => void };
  onGuest?: () => void;
};

export function AuthScreen({ children, link, headerLink, footer, onGuest: guestAction }: Props) {
  const exit = useAuthExit();
  const authenticated = useAuthStore((s) => s.isAuthenticated);
  const onGuest = guestAction ?? (authenticated ? undefined : exit);
  const t = useTranslate();
  const router = useRouter();
  const { isConnected, isInternetReachable } = useNetInfo();
  const offline = isConnected === false || isInternetReachable === false;
  const back = useCanGoBack() ? () => router.back() : exit;
  return (
    <SafeAreaView style={styles.safe}>
      <OnboardingStepHeader
        onBack={back}
        action={
          headerLink && (
            <Link href={headerLink.href} onPress={headerLink.onPress} style={styles.headerLink}>
              <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.Accent}>
                {headerLink.label}
              </Text>
            </Link>
          )
        }
      />
      <KeyboardAwareScreen contentContainerStyle={styles.content}>
        {offline && (
          <Text accessibilityLiveRegion="polite" variant={TEXT_VARIANTS.Callout} style={styles.offline}>
            {t('login.offline')}
          </Text>
        )}
        {children}
        {link && (
          <Link href={link.href} style={styles.link}>
            <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.Accent}>
              {link.label}
            </Text>
          </Link>
        )}
        {onGuest && (
          <Button variant={BUTTON_VARIANTS.Ghost} fullWidth label={t('onboarding.skipAccount')} onPress={onGuest} />
        )}
        {footer}
      </KeyboardAwareScreen>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  content: { flexGrow: 1, paddingBottom: theme.spacing[6] },
  offline: { padding: theme.spacing[5], backgroundColor: theme.colors.semantic.bgSecondary },
  headerLink: { paddingVertical: theme.spacing[4] },
  link: {
    alignSelf: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    textAlign: 'center',
  },
}));
