import type { ReactNode } from 'react';
import { ScrollView, View, Pressable } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';
import { Button, SafeAreaView, Text, TEXT_COLORS, TEXT_VARIANTS } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { OnboardingStepHeader } from '@/components/molecules';
import { useTranslate } from '@/i18n';

type Props = {
  step: 1 | 2 | 3;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onAuth?: () => void;
  onContinue: () => void;
  children: ReactNode;
};

export function OnboardingScreen({ step, title, subtitle, onBack, onAuth, onContinue, children }: Props) {
  const t = useTranslate();
  return (
    <SafeAreaView style={styles.safe}>
      <OnboardingStepHeader step={step} onBack={onBack} />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.header, step === 1 && styles.intro]}>
          <Text accessibilityRole="header" variant={TEXT_VARIANTS.Display} style={styles.title}>
            {title}
          </Text>
          {subtitle && <Text color={TEXT_COLORS.TextSecondary}>{subtitle}</Text>}
        </View>
        {children}
        <View style={styles.footer}>
          {onAuth && (
            <Button
              label={t('onboarding.preferences.account')}
              variant={BUTTON_VARIANTS.Ghost}
              fullWidth
              onPress={onAuth}
            />
          )}
          <Button
            label={step === 3 ? t('onboarding.preferences.finishButton') : t('onboarding.continue')}
            size={BUTTON_SIZES.Large}
            fullWidth
            onPress={onContinue}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

export function OnboardingChoice({
  label,
  selected,
  onSelect,
}: {
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <Pressable
      onPress={onSelect}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      style={[styles.choice, selected && styles.selected]}
    >
      <Text variant={selected ? TEXT_VARIANTS.BodyEmphasis : TEXT_VARIANTS.Body} style={styles.choiceText}>
        {label}
      </Text>
      <View style={[styles.circle, selected && styles.checked]}>{selected && <View style={styles.dot} />}</View>
    </Pressable>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: { flex: 1, backgroundColor: theme.colors.semantic.bgPrimary },
  content: { flexGrow: 1 },
  header: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[8],
    paddingBottom: theme.spacing[6],
    gap: theme.spacing[2],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  intro: { paddingTop: theme.spacing[10], paddingBottom: theme.spacing[9], gap: theme.spacing[4] },
  title: { fontFamily: theme.typography.reader.families.editorial, fontWeight: theme.font.weights.medium },
  choice: {
    minHeight: theme.spacing[16],
    flexDirection: 'row',
    gap: theme.spacing[3],
    alignItems: 'center',
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[3],
    borderBottomWidth: 1,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  choiceText: { flex: 1 },
  selected: { backgroundColor: theme.colors.semantic.bgSecondary },
  circle: {
    height: theme.spacing[6],
    width: theme.spacing[6],
    borderRadius: theme.radius.full,
    borderWidth: 1,
    borderColor: theme.colors.semantic.textSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checked: { borderColor: theme.colors.semantic.accent, borderWidth: theme.spacing[0.5] },
  dot: {
    width: theme.spacing[3],
    height: theme.spacing[3],
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.accent,
  },
  footer: { marginTop: 'auto', gap: theme.spacing[3], padding: theme.spacing[5], paddingBottom: theme.spacing[8] },
}));
