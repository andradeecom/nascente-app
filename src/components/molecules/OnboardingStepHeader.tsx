import type { ReactNode } from 'react';
import { View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CaretLeftIcon } from 'phosphor-react-native/src/icons/CaretLeft';
import { Button, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_VARIANTS } from '@/components/atoms/Button';
import { useTranslate } from '@/i18n';

const ThemedChevronLeft = withUnistyles(CaretLeftIcon, (theme) => ({
  color: theme.colors.semantic.accent,
  size: theme.spacing[5],
}));

type Props = { step?: 1 | 2 | 3; onBack?: () => void; action?: ReactNode };

export function OnboardingStepHeader({ step, onBack, action }: Props) {
  const t = useTranslate();
  return (
    <>
      <View style={styles.row}>
        {onBack ? (
          <Button
            accessibilityRole="button"
            label={t('onboarding.back')}
            onPress={onBack}
            variant={BUTTON_VARIANTS.Ghost}
            icon={<ThemedChevronLeft />}
            style={styles.back}
          />
        ) : (
          <Text variant={TEXT_VARIANTS.Title1} style={styles.brand}>
            Nascente
          </Text>
        )}
        {action ??
          ((step || onBack) && (
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
              {step ? t('onboarding.step', { step }) : 'Nascente'}
            </Text>
          ))}
      </View>
      <View style={styles.track}>{step && <View style={[styles.fill, { width: `${(step / 3) * 100}%` }]} />}</View>
    </>
  );
}

const styles = StyleSheet.create((theme) => ({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: theme.spacing[5],
    minHeight: theme.spacing[16],
  },
  brand: { fontFamily: theme.typography.reader.families.editorial, fontWeight: theme.font.weights.medium },
  back: { paddingHorizontal: theme.spacing[0], minHeight: theme.spacing[12] },
  track: { height: theme.spacing[0.5], backgroundColor: theme.colors.semantic.bgTertiary },
  fill: { flex: 1, backgroundColor: theme.colors.semantic.accent },
}));
