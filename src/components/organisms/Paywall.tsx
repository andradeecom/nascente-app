import { Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CheckIcon } from 'phosphor-react-native/src/icons/Check';
import { TargetIcon } from 'phosphor-react-native/src/icons/Target';
import { XIcon } from 'phosphor-react-native/src/icons/X';
import { Button, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { PlanOption } from '@/components/molecules';
import type { ProBillingCycle } from '@/types/subscription';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '../atoms/Button';

const ThemedCheck = withUnistyles(CheckIcon, (theme) => ({ color: theme.colors.semantic.accent }));

export type PaywallOffer = {
  cycle: ProBillingCycle;
  label: string;
  price: string;
  period: string;
  caption: string;
  badge?: string;
};

type PaywallProps = {
  overline: string;
  title: string;
  subtitle: string;
  offers: PaywallOffer[];
  selectedCycle: ProBillingCycle;
  onSelectCycle: (cycle: ProBillingCycle) => void;
  featuresTitle: string;
  features: string[];
  ctaLabel: string;
  subscribing?: boolean;
  finePrint: string;
  restoreLabel: string;
  termsLabel: string;
  privacyLabel: string;
  closeLabel: string;
  onSubscribe: () => void;
  onRestore: () => void;
  onTerms: () => void;
  onPrivacy: () => void;
  onClose: () => void;
};

export function Paywall({
  overline,
  title,
  subtitle,
  offers,
  selectedCycle,
  onSelectCycle,
  featuresTitle,
  features,
  ctaLabel,
  subscribing = false,
  finePrint,
  restoreLabel,
  termsLabel,
  privacyLabel,
  closeLabel,
  onSubscribe,
  onRestore,
  onTerms,
  onPrivacy,
  onClose,
}: PaywallProps) {
  return (
    <View style={styles.root}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.hero}>
          <View style={styles.heroTopRow}>
            <View style={styles.brandRow}>
              <TargetIcon size={22} color={styles.heroText.color} />
              <Text variant={TEXT_VARIANTS.Overline} style={styles.heroOverline}>
                {overline}
              </Text>
            </View>
            <Pressable
              onPress={onClose}
              hitSlop={8}
              style={styles.close}
              accessibilityRole="button"
              accessibilityLabel={closeLabel}
            >
              <XIcon size={20} color={styles.heroText.color} />
            </Pressable>
          </View>

          <Text variant={TEXT_VARIANTS.Display} style={styles.heroTitle}>
            {title}
          </Text>
          <Text variant={TEXT_VARIANTS.Body} style={styles.heroSubtitle}>
            {subtitle}
          </Text>
        </View>

        <View style={styles.body}>
          <View style={styles.offers}>
            {offers.map((offer) => (
              <PlanOption
                key={offer.cycle}
                label={offer.label}
                price={offer.price}
                period={offer.period}
                caption={offer.caption}
                badge={offer.badge}
                selected={offer.cycle === selectedCycle}
                onSelect={() => onSelectCycle(offer.cycle)}
              />
            ))}
          </View>

          <Text variant={TEXT_VARIANTS.Overline} color={TEXT_COLORS.TextTertiary} style={styles.featuresTitle}>
            {featuresTitle}
          </Text>
          <View style={styles.features}>
            {features.map((feature) => (
              <View key={feature} style={styles.featureRow}>
                <View style={styles.featureCheck}>
                  <ThemedCheck size={14} weight="bold" />
                </View>
                <Text variant={TEXT_VARIANTS.Callout} style={styles.featureText}>
                  {feature}
                </Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>

      <View style={styles.footer}>
        <Button
          variant={BUTTON_VARIANTS.Primary}
          label={ctaLabel}
          onPress={onSubscribe}
          fullWidth
          size={BUTTON_SIZES.Large}
          disabled={subscribing}
        />
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary} style={styles.finePrint}>
          {finePrint}
        </Text>
        <View style={styles.legalRow}>
          <Pressable onPress={onRestore} hitSlop={8} accessibilityRole="button" disabled={subscribing}>
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.Accent} style={styles.legalEmphasis}>
              {restoreLabel}
            </Text>
          </Pressable>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
            {'  ·  '}
          </Text>
          <Pressable onPress={onTerms} hitSlop={8} accessibilityRole="button">
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
              {termsLabel}
            </Text>
          </Pressable>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
            {'  ·  '}
          </Text>
          <Pressable onPress={onPrivacy} hitSlop={8} accessibilityRole="button">
            <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
              {privacyLabel}
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  root: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  scroll: {
    paddingBottom: theme.spacing[6],
  },
  hero: {
    backgroundColor: theme.colors.semantic.accent,
    paddingTop: theme.spacing[8],
    paddingHorizontal: theme.spacing[6],
    paddingBottom: theme.spacing[8],
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: theme.spacing[5],
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  heroText: {
    color: '#FFFFFF',
  },
  heroOverline: {
    color: 'rgba(255,255,255,0.8)',
  },
  close: {
    width: 32,
    height: 32,
    borderRadius: theme.radius.full,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#FFFFFF',
    marginBottom: theme.spacing[3],
  },
  heroSubtitle: {
    color: 'rgba(255,255,255,0.85)',
  },
  body: {
    paddingHorizontal: theme.spacing[6],
    paddingTop: theme.spacing[6],
  },
  offers: {
    gap: theme.spacing[3],
  },
  featuresTitle: {
    marginTop: theme.spacing[8],
    marginBottom: theme.spacing[4],
  },
  features: {
    gap: theme.spacing[4],
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: theme.spacing[3],
  },
  featureCheck: {
    width: 24,
    height: 24,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.accentSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: theme.spacing[0.5],
  },
  featureText: {
    flex: 1,
  },
  footer: {
    paddingHorizontal: theme.spacing[6],
    paddingTop: theme.spacing[4],
    paddingBottom: theme.spacing[8],
    backgroundColor: theme.colors.semantic.bgPrimary,
    borderTopWidth: 1,
    borderTopColor: theme.colors.semantic.bgTertiary,
    gap: theme.spacing[3],
    ...theme.shadows.lg,
  },
  finePrint: {
    textAlign: 'center',
  },
  legalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalEmphasis: {
    fontWeight: theme.font.weights.semibold,
  },
}));
