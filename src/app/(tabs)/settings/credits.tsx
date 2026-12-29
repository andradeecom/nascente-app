import { Linking, Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { ArrowSquareOutIcon } from 'phosphor-react-native/src/icons/ArrowSquareOut';
import { SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { ScreenHeader } from '@/components/organisms';
import { TRANSLATION_CREDITS } from '@/types/bible';
import { useTranslate } from '@/i18n';

const ThemedExternalLink = withUnistyles(ArrowSquareOutIcon, (theme) => ({ color: theme.colors.semantic.accent }));
export default function CreditsScreen() {
  const translate = useTranslate();
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={translate('settings.credits.title')} />
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.intro}>
          {translate('settings.credits.intro')}
        </Text>
        {TRANSLATION_CREDITS.map((credit) => (
          <View key={credit.id} style={styles.credit}>
            <Text style={styles.title}>{credit.title}</Text>
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
              {credit.license}
            </Text>
            {credit.copyright ? (
              <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                {credit.copyright}
              </Text>
            ) : null}
            {credit.attribution && credit.attributionUrl ? (
              <CreditLink label={credit.attribution} url={credit.attributionUrl} />
            ) : null}
            <CreditLink label={translate('settings.credits.viewLicense')} url={credit.licenseUrl ?? credit.sourceUrl} />
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
function CreditLink({ label, url }: { label: string; url: string }) {
  return (
    <Pressable style={styles.link} onPress={() => void Linking.openURL(url)} accessibilityRole="link">
      <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
        {label}
      </Text>
      <ThemedExternalLink size={16} />
    </Pressable>
  );
}
const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  scroll: { paddingBottom: theme.spacing[24] },
  intro: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  credit: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    gap: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
    fontWeight: theme.font.weights.medium,
  },
  link: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing[1], minHeight: theme.spacing[12] },
}));
