import { useState } from 'react';
import { nativeApplicationVersion, nativeBuildVersion } from 'expo-application';
import { Pressable, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { AppModal } from '@/components/molecules';
import { DeveloperSettings } from '@/components/organisms';
import { useDeveloperSettings } from '@/hooks/use-developer-settings';
import { useAuthStore } from '@/stores/auth';
import { READER_FONT_OPTIONS, useReaderStore, type ReaderFont } from '@/stores/reader';
import { typography } from '@/theme/typography';
import { useTranslate } from '@/i18n';
import useSettingsScreen from './use-settings-screen';

type Choice = 'language' | 'theme' | 'font';
export default function SettingsScreen() {
  const t = useTranslate();
  const developer = useDeveloperSettings();
  const user = useAuthStore((s) => s.user);
  const [choice, setChoice] = useState<Choice>('language');
  const [choiceVisible, setChoiceVisible] = useState(false);
  const openChoice = (next: Choice) => {
    setChoice(next);
    setChoiceVisible(true);
  };
  const font = useReaderStore((s) => s.font);
  const setFont = useReaderStore((s) => s.setFont);
  const {
    isAuthenticated,
    isPro,
    theme,
    setTheme,
    themeOptions,
    locale,
    setLocale,
    languageOptions,
    currentTextSizeLabel,
    handleProfilePress,
    handleTextSizePress,
    handleSubscriptionPress,
    handleRestorePress,
    handleCreditsPress,
    handleSupportPress,
  } = useSettingsScreen();
  const options =
    choice === 'language'
      ? languageOptions
      : choice === 'font'
        ? READER_FONT_OPTIONS.map((value) => ({ value, label: typography.reader.families[value] }))
        : themeOptions;
  const version = nativeApplicationVersion + (nativeBuildVersion ? ` (${nativeBuildVersion})` : '');
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <Text style={styles.title}>{t('tabs.settings')}</Text>
        </View>
        <Pressable onPress={handleProfilePress} style={styles.row} accessibilityRole="button">
          <View style={styles.rowText}>
            <Text variant={TEXT_VARIANTS.BodyEmphasis}>
              {isAuthenticated
                ? `${user?.firstName ?? ''} ${user?.lastName ?? ''}`.trim() || user?.email
                : t('settings.createAccount')}
            </Text>
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
              {isAuthenticated ? t(isPro ? 'settings.proAccount' : 'settings.freeAccount') : t('settings.syncSubtitle')}
            </Text>
          </View>
          <Text color={TEXT_COLORS.Accent}>›</Text>
        </Pressable>
        <View style={styles.group}>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
            {t('settings.readingGroup')}
          </Text>
        </View>
        <Row
          label={t('settings.language')}
          value={languageOptions.find((o) => o.value === locale)?.label}
          onPress={() => openChoice('language')}
        />
        <Row
          label={t('settings.theme')}
          value={themeOptions.find((o) => o.value === theme)?.label}
          onPress={() => openChoice('theme')}
        />
        <Row label={t('settings.textSize')} value={currentTextSizeLabel} onPress={handleTextSizePress} />
        <Row label={t('settings.font')} value={typography.reader.families[font]} onPress={() => openChoice('font')} />
        <View style={styles.group}>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
            {t('settings.accountGroup')}
          </Text>
        </View>
        {isAuthenticated ? <Row label={t('settings.manageSubscription')} onPress={handleSubscriptionPress} /> : null}
        <Row label={t('paywall.restore')} onPress={handleRestorePress} />
        <Row label={t('settings.credits.row')} onPress={handleCreditsPress} />
        <Row label={t('settings.support')} onPress={handleSupportPress} />
        {nativeApplicationVersion ? (
          <Pressable onPress={developer.tapVersion} style={styles.version}>
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
              {t('settings.version', { version })}
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
      <AppModal visible={choiceVisible} onClose={() => setChoiceVisible(false)}>
        <View style={styles.choices}>
          {options.map((option) => (
            <Button
              key={option.value}
              variant={BUTTON_VARIANTS.Secondary}
              label={option.label}
              onPress={() => {
                if (choice === 'language') setLocale(option.value as typeof locale);
                else if (choice === 'font') setFont(option.value as ReaderFont);
                else setTheme(option.value as typeof theme);
                setChoiceVisible(false);
              }}
            />
          ))}
        </View>
      </AppModal>
      {developer.visible && <DeveloperSettings onClose={developer.close} />}
    </SafeAreaView>
  );
}
function Row({ label, value, onPress }: { label: string; value?: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      <Text color={TEXT_COLORS.Accent} style={styles.value}>
        {value ? `${value} ›` : '›'}
      </Text>
    </Pressable>
  );
}
const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  content: { paddingBottom: theme.spacing[12] },
  header: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title1,
    lineHeight: theme.font.lineHeights.title1,
    fontWeight: theme.font.weights.medium,
  },
  row: {
    minHeight: theme.spacing[16],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  rowText: { flex: 1, gap: theme.spacing[1] },
  rowLabel: { flex: 1 },
  value: { textAlign: 'right', flexShrink: 1 },
  group: {
    backgroundColor: theme.colors.semantic.bgSecondary,
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  version: { alignItems: 'center', padding: theme.spacing[5] },
  choices: { gap: theme.spacing[2], paddingTop: theme.spacing[5] },
}));
