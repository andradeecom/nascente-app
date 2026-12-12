import { useState } from 'react';
import { Pressable, ScrollView, Text as NativeText, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Check, Share2 } from 'lucide-react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Button, SafeAreaView, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_SIZES } from '@/components/atoms/Button';
import { ScreenHeader } from '@/components/organisms';
import { useTranslate } from '@/i18n';
import { SHARE_PRESETS, shareFontSize } from '@/lib/verse-share';
import useShareVerseScreen from './use-share-verse-screen';

// Fixed output geometry and credit size preserve the 9:16 artwork and its fit across themes.
const CARD_WIDTH = 360;
const CARD_HEIGHT = 640;
const CARD_PADDING = 32;
const ARTWORK_CREDIT_FONT_SIZE = 12;
const MIN_FONT_SIZE = 18;
const ShareIcon = withUnistyles(Share2, (theme) => ({ color: theme.colors.semantic.bgPrimary }));

export default function ShareVerseScreen() {
  const {
    card,
    cardRef,
    preset,
    choosePreset,
    fits,
    fitKnown,
    setFits,
    setLaidOut,
    busy,
    canShare,
    sharingAvailable,
    loadState,
    share,
    requestKey,
  } = useShareVerseScreen();
  const translate = useTranslate();
  const { width, height } = useWindowDimensions();
  const scale = Math.min((width - CARD_PADDING * 2) / CARD_WIDTH, Math.max(0.35, (height - 330) / CARD_HEIGHT), 0.8);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScreenHeader title={translate('verseShare.title')} />
      <ScrollView contentContainerStyle={styles.content}>
        {card ? (
          <ShareCard
            key={requestKey}
            card={card}
            cardRef={cardRef}
            preset={preset}
            scale={scale}
            setFits={setFits}
            setLaidOut={setLaidOut}
          />
        ) : (
          <Text color={loadState === 'error' ? TEXT_COLORS.Danger : TEXT_COLORS.TextPrimary}>
            {translate(loadState === 'error' ? 'verseShare.loadError' : 'common.loading')}
          </Text>
        )}
        {card && fitKnown && !fits && <Text color={TEXT_COLORS.Danger}>{translate('verseShare.tooLong')}</Text>}
        <View style={styles.controls}>
          <Text variant={TEXT_VARIANTS.Body} style={styles.heading}>
            {translate('verseShare.backgroundColors')}
          </Text>
          <View style={styles.presets}>
            {(Object.keys(SHARE_PRESETS) as (keyof typeof SHARE_PRESETS)[]).map((value) => (
              <Pressable
                key={value}
                testID={`verse-share-preset-${value}`}
                accessibilityLabel={translate(`verseShare.${value}`)}
                onPress={() => choosePreset(value)}
                disabled={busy}
                accessibilityRole="radio"
                accessibilityState={{ selected: preset === value }}
                style={[styles.swatchTouch, preset === value && styles.selectedSwatch]}
              >
                <LinearGradient colors={SHARE_PRESETS[value].background} style={styles.swatch}>
                  {preset === value && <Check size={18} color={SHARE_PRESETS[value].text} />}
                </LinearGradient>
              </Pressable>
            ))}
          </View>
          <Button
            label={translate('verseShare.share')}
            onPress={share}
            disabled={!canShare}
            fullWidth
            size={BUTTON_SIZES.Large}
            style={styles.shareButton}
            icon={<ShareIcon size={20} />}
          />
          {sharingAvailable === false ? (
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary} style={styles.heading}>
              {translate('verseShare.unavailable')}
            </Text>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function ShareCard({
  card,
  cardRef,
  preset,
  scale,
  setFits,
  setLaidOut,
}: {
  card: NonNullable<ReturnType<typeof import('@/lib/verse-share').buildShareCard>>;
  cardRef: React.RefObject<React.ComponentRef<typeof View> | null>;
  preset: keyof typeof SHARE_PRESETS;
  scale: number;
  setFits: (value: boolean) => void;
  setLaidOut: () => void;
}) {
  const [size, setSize] = useState(() => Math.min(28, shareFontSize(card.text)));
  const palette = SHARE_PRESETS[preset];
  return (
    <View style={[styles.previewShadow, { width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }]}>
      <View style={styles.preview}>
        <View style={{ width: CARD_WIDTH, height: CARD_HEIGHT, transform: [{ scale }], transformOrigin: 'top left' }}>
          <View ref={cardRef} collapsable={false} onLayout={setLaidOut} style={styles.card}>
            <LinearGradient colors={palette.background} style={StyleSheet.absoluteFill} />
            <View
              style={styles.cardContent}
              onLayout={(event) => {
                const fits = event.nativeEvent.layout.height <= CARD_HEIGHT - 2 * CARD_PADDING;
                if (!fits && size > MIN_FONT_SIZE) setSize(Math.max(MIN_FONT_SIZE, size - 2));
                else setFits(fits);
              }}
            >
              <NativeText
                allowFontScaling={false}
                style={[styles.verse, { color: palette.text, fontSize: size, lineHeight: size * 1.3 }]}
              >
                {card.text}
              </NativeText>
              <View style={[styles.divider, { backgroundColor: palette.text }]} />
              <NativeText allowFontScaling={false} style={[styles.reference, { color: palette.text }]}>
                {card.reference}
              </NativeText>
              <NativeText allowFontScaling={false} style={[styles.footer, { color: palette.text }]}>
                Nascente · https://www.nascente.app/
              </NativeText>
              <NativeText allowFontScaling={false} style={[styles.footer, { color: palette.text }]}>
                {card.footer}
              </NativeText>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  content: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[4],
    paddingHorizontal: theme.spacing[4],
    paddingBottom: theme.spacing[6],
  },
  previewShadow: { borderRadius: theme.radius.lg, ...theme.shadows.sm },
  preview: { width: '100%', height: '100%', overflow: 'hidden', borderRadius: theme.radius.lg },
  card: {
    width: CARD_WIDTH,
    height: CARD_HEIGHT,
    padding: CARD_PADDING,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContent: { width: '100%', flexShrink: 0 },
  verse: { textAlign: 'center', fontFamily: 'Literata' },
  divider: { width: theme.spacing[12], height: 1, opacity: 0.5, alignSelf: 'center', marginTop: theme.spacing[6] },
  reference: { textAlign: 'center', fontSize: theme.font.sizes.title3, marginTop: theme.spacing[4] },
  footer: { textAlign: 'center', fontSize: ARTWORK_CREDIT_FONT_SIZE, marginTop: theme.spacing[2] },
  controls: { width: '100%', gap: theme.spacing[3] },
  shareButton: { minHeight: theme.spacing[14] },
  heading: { textAlign: 'center' },
  presets: { flexDirection: 'row', justifyContent: 'space-between' },
  swatchTouch: {
    width: theme.spacing[12],
    height: theme.spacing[12],
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: theme.spacing[0.5],
    borderColor: 'transparent',
  },
  swatch: {
    width: theme.spacing[9],
    height: theme.spacing[9],
    borderRadius: theme.radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selectedSwatch: { borderColor: theme.colors.semantic.accent },
}));
