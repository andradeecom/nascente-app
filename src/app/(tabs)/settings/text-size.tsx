import { AccessibilityInfo, ScrollView, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { ScreenHeader } from '@/components/organisms';
import { FONT_SIZE_OPTIONS, useReaderStore } from '@/stores/reader';
import { useTranslate } from '@/i18n';
import { typography } from '@/theme/typography';

export default function TextSizeScreen() {
  const translate = useTranslate();
  const fontSize = useReaderStore((s) => s.fontSize);
  const setFontSize = useReaderStore((s) => s.setFontSize);
  const font = useReaderStore((s) => s.font);
  const currentSize = typography.reader.sizes[fontSize];
  const currentLineHeight = currentSize * typography.reader.lineHeightMultipliers[fontSize];
  const fontSizeIndex = Math.max(0, FONT_SIZE_OPTIONS.indexOf(fontSize));
  const changeSize = (index: number) => {
    const next = FONT_SIZE_OPTIONS[index];
    if (!next) return;
    setFontSize(next);
    AccessibilityInfo.announceForAccessibility(
      `${translate(`settings.textSizeOptions.${next}`)}, ${typography.reader.sizes[next]} pt`
    );
  };
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={translate('settings.textSizeTitle')} />
      <ScrollView contentContainerStyle={styles.container}>
        <View style={styles.heading}>
          <Text variant={TEXT_VARIANTS.Label}>{translate('settings.textSize')}</Text>
          <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
            {translate(`settings.textSizeOptions.${fontSize}`)} · {currentSize} pt
          </Text>
        </View>
        <View style={styles.controls}>
          <Button
            variant={BUTTON_VARIANTS.Secondary}
            label="−"
            accessibilityLabel={translate('settings.decreaseTextSize')}
            disabled={fontSizeIndex === 0}
            onPress={() => changeSize(fontSizeIndex - 1)}
          />
          <Text style={styles.size}>{currentSize} pt</Text>
          <Button
            variant={BUTTON_VARIANTS.Secondary}
            label="+"
            accessibilityLabel={translate('settings.increaseTextSize')}
            disabled={fontSizeIndex === FONT_SIZE_OPTIONS.length - 1}
            onPress={() => changeSize(fontSizeIndex + 1)}
          />
        </View>
        <View style={styles.preview}>
          <Text
            style={{
              fontFamily: typography.reader.families[font],
              fontSize: currentSize,
              lineHeight: currentLineHeight,
            }}
          >
            {translate('settings.textSizePreview')}
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  container: { paddingHorizontal: theme.spacing[5], paddingVertical: theme.spacing[6], gap: theme.spacing[6] },
  heading: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: theme.spacing[2] },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing[3] },
  size: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
  },
  preview: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
    padding: theme.spacing[5],
  },
}));
