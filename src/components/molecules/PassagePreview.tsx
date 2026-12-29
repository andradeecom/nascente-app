import { View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, Text, TEXT_VARIANTS, TEXT_COLORS } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useVerse } from '@/hooks/use-bible';
import { useTranslate } from '@/i18n';
import { TRANSLATIONS, type TranslationId } from '@/types/bible';
import { typography } from '@/theme/typography';

export function PassagePreview({
  translationId,
  fontSize = typography.reader.sizes.xl,
  lineHeight = fontSize * typography.reader.lineHeightMultipliers.small,
}: {
  translationId: TranslationId;
  fontSize?: number;
  lineHeight?: number;
}) {
  const t = useTranslate();
  const verse = useVerse(translationId, 43, 1, 1);
  return (
    <View style={styles.section}>
      <View style={styles.heading}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent}>
          {t('onboarding.preferences.previewReference')}
        </Text>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary} style={styles.name}>
          {TRANSLATIONS[translationId].label}
        </Text>
      </View>
      {verse.data ? (
        <Text style={[styles.passage, { fontSize, lineHeight }]} accessibilityLiveRegion="polite">
          {verse.data.text}
        </Text>
      ) : verse.isPending ? (
        <Text>{t('common.loading')}</Text>
      ) : (
        <Button label={t('common.retry')} variant={BUTTON_VARIANTS.Ghost} onPress={() => void verse.refetch()} />
      )}
    </View>
  );
}
const styles = StyleSheet.create((theme) => ({
  section: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[7],
    gap: theme.spacing[4],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  heading: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing[2] },
  name: { flexShrink: 1, textAlign: 'right' },
  passage: {
    borderLeftWidth: theme.spacing[0.5],
    borderColor: theme.colors.semantic.accent,
    paddingLeft: theme.spacing[4],
    fontFamily: theme.typography.reader.families.editorial,
    fontWeight: theme.font.weights.medium,
  },
}));
