import { useState } from 'react';
import type { ComponentRef, RefObject } from 'react';
import { Pressable, ScrollView, Text as NativeText, useWindowDimensions, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { ShareActionIcon } from '@/components/atoms/action-icons';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { Button, SafeAreaView, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';
import { SHARE_PRESETS, shareFontSize } from '@/lib/verse-share';
import type { buildShareCard } from '@/lib/verse-share';
import { spacing } from '@/theme/spacing';
import useShareVerseScreen from './use-share-verse-screen';

const CARD_WIDTH = 360;
const CARD_HEIGHT = 640;
const CARD_PADDING = spacing[5];
const MIN_FONT_SIZE = 16;
const PRESETS = Object.keys(SHARE_PRESETS) as (keyof typeof SHARE_PRESETS)[];
const ShareIcon = withUnistyles(ShareActionIcon, (theme) => ({ color: theme.colors.semantic.onAccent }));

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
    exportError,
    loadState,
    share,
    goBack,
    requestKey,
  } = useShareVerseScreen();
  const t = useTranslate();
  const { width } = useWindowDimensions();
  const scale = Math.min(1, (width - spacing[5] * 2) / CARD_WIDTH);
  const status =
    exportError ??
    (sharingAvailable === false ? t('verseShare.unavailable') : fitKnown && !fits ? t('verseShare.tooLong') : null);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'left', 'right', 'bottom']}>
      <View style={styles.header}>
        <Text accessibilityRole="header" variant={TEXT_VARIANTS.Title1} style={styles.title}>
          {t('verseShare.title')}
        </Text>
        <Button
          label={t('verseShare.back')}
          accessibilityRole="button"
          variant={BUTTON_VARIANTS.Ghost}
          size={BUTTON_SIZES.Small}
          onPress={goBack}
        />
      </View>
      <ScrollView contentContainerStyle={styles.content} removeClippedSubviews={false}>
        {card ? (
          <ShareArtwork
            key={requestKey}
            card={card}
            cardRef={cardRef}
            preset={preset}
            scale={scale}
            setFits={setFits}
            setLaidOut={setLaidOut}
          />
        ) : (
          <Text
            accessibilityLiveRegion="polite"
            color={loadState === 'error' ? TEXT_COLORS.Danger : TEXT_COLORS.TextPrimary}
          >
            {t(loadState === 'error' ? 'verseShare.loadError' : 'common.loading')}
          </Text>
        )}
      </ScrollView>
      <View style={styles.controls}>
        <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary} accessibilityRole="header">
          {t('verseShare.selectedBackground', { preset: t(`verseShare.${preset}`) })}
        </Text>
        <View accessibilityRole="radiogroup" style={styles.presets}>
          {PRESETS.map((value) => (
            <Pressable
              key={value}
              testID={`verse-share-preset-${value}`}
              accessibilityLabel={t(`verseShare.${value}`)}
              onPress={() => choosePreset(value)}
              disabled={busy}
              accessibilityRole="radio"
              accessibilityState={{ checked: preset === value, disabled: busy }}
              style={[styles.swatchTouch, preset === value && styles.selectedSwatch]}
            >
              <LinearGradient colors={SHARE_PRESETS[value].background} style={styles.swatch}>
                {preset === value && <CheckIcon size={18} color={SHARE_PRESETS[value].text} />}
              </LinearGradient>
            </Pressable>
          ))}
        </View>
        {status && (
          <Text
            accessibilityLiveRegion="polite"
            variant={TEXT_VARIANTS.Callout}
            color={sharingAvailable === false ? TEXT_COLORS.TextSecondary : TEXT_COLORS.Danger}
          >
            {status}
          </Text>
        )}
        <Button
          label={t(busy ? 'verseShare.preparing' : 'verseShare.shareImage')}
          onPress={share}
          disabled={!canShare}
          accessibilityRole="button"
          accessibilityState={{ busy, disabled: !canShare }}
          fullWidth
          size={BUTTON_SIZES.Large}
          icon={<ShareIcon size={20} />}
        />
      </View>
    </SafeAreaView>
  );
}

function ShareArtwork({
  card,
  cardRef,
  preset,
  scale,
  setFits,
  setLaidOut,
}: {
  card: NonNullable<ReturnType<typeof buildShareCard>>;
  cardRef: RefObject<ComponentRef<typeof View> | null>;
  preset: keyof typeof SHARE_PRESETS;
  scale: number;
  setFits: (value: boolean) => void;
  setLaidOut: () => void;
}) {
  const [size, setSize] = useState(() => Math.min(32, shareFontSize(card.text)));
  const [artworkHeight, setArtworkHeight] = useState(CARD_HEIGHT);
  const palette = SHARE_PRESETS[preset];

  return (
    <View style={[styles.preview, { width: CARD_WIDTH * scale, height: artworkHeight * scale }]}>
      <View style={{ width: CARD_WIDTH, height: artworkHeight, transform: [{ scale }], transformOrigin: 'top left' }}>
        <View
          ref={cardRef}
          collapsable={false}
          onLayout={setLaidOut}
          style={[styles.artwork, { height: artworkHeight }]}
        >
          <LinearGradient colors={palette.background} style={StyleSheet.absoluteFill} />
          <View
            style={styles.artworkContent}
            onLayout={(event) => {
              const requiredHeight = Math.ceil(event.nativeEvent.layout.height + 2 * CARD_PADDING);
              if (requiredHeight > CARD_HEIGHT && size > MIN_FONT_SIZE) {
                setSize(Math.max(MIN_FONT_SIZE, size - 2));
                return;
              }
              setArtworkHeight(Math.max(requiredHeight, CARD_HEIGHT));
              setFits(requiredHeight <= CARD_HEIGHT);
            }}
          >
            <NativeText
              allowFontScaling={false}
              style={[styles.verse, { color: palette.text, fontSize: size, lineHeight: size * 1.2 }]}
            >
              {card.text}
            </NativeText>
            <NativeText allowFontScaling={false} style={[styles.reference, { color: palette.text }]}>
              {card.reference}
            </NativeText>
            <View style={[styles.divider, { backgroundColor: palette.text }]} />
            <View style={styles.credits}>
              {card.credits.map((line) => (
                <NativeText key={line} allowFontScaling={false} style={[styles.credit, { color: palette.text }]}>
                  {line}
                </NativeText>
              ))}
            </View>
            <NativeText allowFontScaling={false} style={[styles.brand, { color: palette.text }]}>
              Nascente · https://www.nascente.app/
            </NativeText>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  title: { flex: 1, fontFamily: theme.typography.reader.families.editorial },
  content: {
    alignItems: 'center',
    gap: theme.spacing[4],
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
  },
  preview: {
    overflow: 'hidden',
    outlineWidth: StyleSheet.hairlineWidth,
    outlineColor: theme.colors.semantic.outline,
  },
  artwork: {
    width: CARD_WIDTH,
    padding: CARD_PADDING,
    justifyContent: 'center',
  },
  artworkContent: { flexShrink: 0 },
  verse: {
    fontFamily: theme.typography.reader.families.editorial,
    fontWeight: theme.font.weights.medium,
  },
  reference: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.body,
    fontWeight: theme.font.weights.semibold,
    marginTop: theme.spacing[4],
  },
  divider: { height: 1, opacity: theme.opacity[40], marginVertical: theme.spacing[4] },
  credits: { gap: theme.spacing[1] },
  credit: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.metadata,
    lineHeight: theme.font.lineHeights.metadata,
  },
  brand: {
    fontFamily: theme.font.family,
    fontSize: theme.font.sizes.metadata,
    fontWeight: theme.font.weights.semibold,
    marginTop: theme.spacing[4],
  },
  controls: {
    gap: theme.spacing[2],
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.semantic.bgTertiary,
    paddingTop: theme.spacing[3],
    paddingHorizontal: theme.spacing[5],
    paddingBottom: theme.spacing[2],
  },
  presets: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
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
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.outline,
  },
  selectedSwatch: { borderColor: theme.colors.semantic.accent },
}));
