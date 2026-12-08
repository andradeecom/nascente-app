import { Linking, ScrollView } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { PressableScale } from 'pressto';
import { ExternalLink } from 'lucide-react-native';
import { SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { Card } from '@/components/molecules';
import { ScreenHeader } from '@/components/organisms';
import { TRANSLATION_CREDITS } from '@/types/bible';
import { spacing } from '@/theme/spacing';
import { useTranslate } from '@/i18n';

const ThemedExternalLink = withUnistyles(ExternalLink, (theme) => ({ color: theme.colors.semantic.accent }));

/**
 * Credits / attribution screen. Lists every bundled translation with its license
 * + source. Required because some bundled translations are CC-BY / CC-BY-SA,
 * which obligate attribution. Data-driven by `TRANSLATION_CREDITS` so enabling a
 * new translation automatically surfaces (and credits) it here.
 */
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
          <Card key={credit.id}>
            <Card.Header>
              <Text variant={TEXT_VARIANTS.BodyEmphasis}>{credit.title}</Text>
              <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                {credit.license}
              </Text>
            </Card.Header>
            <Card.Body>
              {credit.copyright && (
                <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
                  {credit.copyright}
                </Text>
              )}
              {credit.attribution && credit.attributionUrl && (
                <CreditLink label={credit.attribution} url={credit.attributionUrl} />
              )}
              <CreditLink
                label={translate('settings.credits.viewLicense')}
                url={credit.licenseUrl ?? credit.sourceUrl}
              />
            </Card.Body>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

type CreditLinkProps = {
  label: string;
  url: string;
};

function CreditLink({ label, url }: CreditLinkProps) {
  return (
    <PressableScale
      // Plain (non-Unistyles) object — `PressableScale` (pressto) is
      // Reanimated-based and a Unistyles `styles.X` trips the "empty
      // object is not a valid style value" error (the `unistyles_<hash>`
      // marker never binds on a non-Unistyles surface). `StyleSheet.flatten`
      // does NOT help (keeps the marker); use a plain object. See
      // CLAUDE.md → Reanimated + Unistyles.
      style={linkRow}
      onPress={() => Linking.openURL(url)}
    >
      <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.Accent}>
        {label}
      </Text>
      <ThemedExternalLink size={13} />
    </PressableScale>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgSecondary,
  },
  scroll: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[6],
    paddingBottom: theme.spacing[24],
    gap: theme.spacing[3],
  },
  intro: {
    marginBottom: theme.spacing[2],
  },
}));

// Plain (non-Unistyles) object — this sits on a `PressableScale` (Reanimated);
// a Unistyles `styles.X` there trips the "empty object" error (see the
// PressableScale note above). Spacing tokens are theme-independent, so a plain
// object loses nothing.
const linkRow = {
  flexDirection: 'row',
  alignItems: 'center',
  gap: spacing[1],
} as const;
