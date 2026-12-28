import { ActivityIndicator, View } from 'react-native';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';

import { SafeAreaView } from '@/components/atoms';

import { AuthLinkStatus } from '@/components/organisms';
import { useThemeStore } from '@/stores/theme';
import { useTranslate } from '@/i18n';
import useConfirmEmailScreen from './use-confirm-email-screen';

export default function ConfirmEmailScreen() {
  const t = useTranslate();
  const { status, handleContinue, handleGoToLogin } = useConfirmEmailScreen();
  const themeName = useThemeStore((s) => s.theme);
  const theme = UnistylesRuntime.getTheme(themeName);

  if (status === 'resolving') {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <ActivityIndicator size="large" color={theme.colors.semantic.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (status === 'error') {
    return (
      <AuthLinkStatus
        title={t('confirmEmail.errorTitle')}
        description={t('confirmEmail.errorDescription')}
        actionLabel={t('confirmEmail.errorAction')}
        onAction={handleGoToLogin}
      />
    );
  }

  return (
    <AuthLinkStatus
      title={t('confirmEmail.successTitle')}
      description={t('confirmEmail.successDescription')}
      actionLabel={t('confirmEmail.successAction')}
      onAction={handleContinue}
    />
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: theme.spacing[6],
  },
}));
