import { ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Switch, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { AppModal } from '@/components/molecules';
import { useQAControls } from '@/hooks/use-developer-settings';
import { useTranslate } from '@/i18n';
import { hotUpdater } from '@/lib/hot-updater';

export function DeveloperSettings({ onClose }: { onClose: () => void }) {
  const t = useTranslate();
  const { backend, cohort, qa, setQA, busy, status, check } = useQAControls();
  const message = hotUpdater ? status : 'unavailable';
  const details = [
    { label: t('settings.developer.cohort'), value: cohort },
    { label: t('settings.developer.installation'), value: hotUpdater?.getInstallId() },
    { label: t('settings.developer.bundle'), value: hotUpdater?.getBundleId() },
    { label: t('settings.developer.backend'), value: backend },
  ];
  return (
    <AppModal visible onClose={onClose}>
      <Text variant={TEXT_VARIANTS.Title3} style={styles.title}>
        {t('settings.developer.title')}
      </Text>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.row}>
          <Text variant={TEXT_VARIANTS.BodyEmphasis}>{t('settings.developer.qa')}</Text>
          <Switch
            value={qa}
            disabled={!cohort || busy}
            onValueChange={setQA}
            accessibilityLabel={t('settings.developer.qa')}
          />
        </View>
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
          {t('settings.developer.help')}
        </Text>
        {details.map(({ label, value }) =>
          value ? (
            <View key={label} style={styles.detail}>
              <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                {label}
              </Text>
              <Text selectable variant={TEXT_VARIANTS.Callout}>
                {value}
              </Text>
            </View>
          ) : null
        )}
        <Button label={t('settings.developer.check')} fullWidth disabled={busy || !hotUpdater} onPress={check} />
        {message && (
          <Text accessibilityLiveRegion="polite" variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
            {t(`settings.developer.${message}`)}
          </Text>
        )}
      </ScrollView>
    </AppModal>
  );
}

const styles = StyleSheet.create((theme) => ({
  title: { paddingBottom: theme.spacing[8] },
  content: { gap: theme.spacing[3], paddingBottom: theme.spacing[1], paddingHorizontal: theme.spacing[2] },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  detail: { gap: theme.spacing[1] },
}));
