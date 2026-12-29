import { AccessibilityInfo, ActivityIndicator, Pressable, ScrollView, View } from 'react-native';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { AiActionIcon } from '@/components/atoms/action-icons';
import { Button, Input, SafeAreaView, Text, TEXT_VARIANTS, TEXT_COLORS } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { AppModal, KeyboardAwareScreen } from '@/components/molecules';
import { ProLockCard } from '@/components/organisms';
import { useRouter } from 'expo-router';
import useCreatePlanScreen from './use-create-plan-screen';

const ThemedActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));

const EXAMPLE_KEYS = ['anxiety', 'gratitude', 'forgiveness', 'hope', 'grief'] as const;

export default function CreatePlanScreen() {
  const router = useRouter();
  const {
    translate,
    isPro,
    proRequiresAccount,
    handleUpgrade,
    step,
    topic,
    setTopic,
    inputHeight,
    handleInputContentSize,
    days,
    setDays,
    minDays,
    maxDays,
    canGenerate,
    generating,
    saving,
    preview,
    previewDays,
    handleSelectExample,
    handleGenerate,
    handleBackToInput,
    handleSave,
    notice,
    closeNotice,
  } = useCreatePlanScreen();

  if (!isPro) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>{translate('aiPlan.title')}</Text>
          <Pressable onPress={() => router.back()} accessibilityRole="button">
            <Text color={TEXT_COLORS.Accent}>{translate('aiPlan.back')}</Text>
          </Pressable>
        </View>
        <View style={styles.lockContent}>
          <ProLockCard
            icon={AiActionIcon}
            title={translate('plans.proLock.title')}
            description={translate('plans.proLock.description')}
            ctaLabel={translate('plans.proLock.action')}
            hint={proRequiresAccount ? translate('paywall.requiresAccount') : undefined}
            onPress={handleUpgrade}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top']} style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>{translate('aiPlan.title')}</Text>
        <Pressable onPress={step === 'preview' ? handleBackToInput : () => router.back()} accessibilityRole="button">
          <Text color={TEXT_COLORS.Accent}>{translate('aiPlan.back')}</Text>
        </Pressable>
      </View>

      {step === 'input' ? (
        <KeyboardAwareScreen contentContainerStyle={styles.content}>
          <Text style={styles.question}>{translate('aiPlan.question')}</Text>

          <Input
            value={topic}
            onChangeText={setTopic}
            placeholder={translate('aiPlan.inputPlaceholder')}
            multiline
            onContentSizeChange={(e) => handleInputContentSize(e.nativeEvent.contentSize.height)}
            style={[styles.input, { height: inputHeight }]}
            editable={!generating}
          />

          <View style={styles.examples}>
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
              {translate('aiPlan.examplesLabel')}
            </Text>
            <View style={styles.exampleChips}>
              {EXAMPLE_KEYS.map((key) => {
                const label = translate(`aiPlan.examples.${key}`);
                return (
                  <Pressable
                    key={key}
                    onPress={() => handleSelectExample(label)}
                    style={({ pressed }) => [styles.chip, pressed && styles.chipPressed]}
                    disabled={generating}
                  >
                    <Text variant={TEXT_VARIANTS.Label}>{label}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.daysSection}>
            <Text variant={TEXT_VARIANTS.Label}>{translate('aiPlan.durationLabel')}</Text>
            <View style={styles.daysHeader}>
              <Button
                variant={BUTTON_VARIANTS.Secondary}
                label="−"
                accessibilityLabel={translate('aiPlan.decreaseDays')}
                disabled={days <= minDays || generating}
                onPress={() => {
                  const value = Math.max(minDays, days - 1);
                  setDays(value);
                  AccessibilityInfo.announceForAccessibility(translate('aiPlan.daysValue', { count: value }));
                }}
              />
              <Text style={styles.dayValue}>{translate('aiPlan.daysValue', { count: days })}</Text>
              <Button
                variant={BUTTON_VARIANTS.Secondary}
                label="+"
                accessibilityLabel={translate('aiPlan.increaseDays')}
                disabled={days >= maxDays || generating}
                onPress={() => {
                  const value = Math.min(maxDays, days + 1);
                  setDays(value);
                  AccessibilityInfo.announceForAccessibility(translate('aiPlan.daysValue', { count: value }));
                }}
              />
            </View>
          </View>

          <View style={styles.quotaNote}>
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextTertiary}>
              {translate('aiPlan.quotaNote')}
            </Text>
            <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextTertiary}>
              {translate('aiPlan.retentionNote')}
            </Text>
            <Button
              size={BUTTON_SIZES.Large}
              fullWidth
              label={generating ? translate('aiPlan.generating') : translate('aiPlan.generateButton')}
              onPress={handleGenerate}
              disabled={!canGenerate}
            />
          </View>
          {generating ? (
            <View style={styles.generatingRow}>
              <ThemedActivityIndicator />
              <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                {translate('aiPlan.generatingHint')}
              </Text>
            </View>
          ) : null}
        </KeyboardAwareScreen>
      ) : (
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          {preview ? (
            <>
              <Text variant={TEXT_VARIANTS.Title2}>{preview.title}</Text>
              {preview.description ? (
                <Text variant={TEXT_VARIANTS.Body} color={TEXT_COLORS.TextSecondary}>
                  {preview.description}
                </Text>
              ) : null}

              <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.TextSecondary}>
                {translate('aiPlan.daysValue', { count: preview.totalDays })}
              </Text>

              <View style={styles.dayList}>
                {previewDays.map((d) => (
                  <View key={d.day} style={styles.dayRow}>
                    <Text variant={TEXT_VARIANTS.Label} color={TEXT_COLORS.Accent} style={styles.dayNumber}>
                      {translate('aiPlan.dayLabel', { day: d.day })}
                    </Text>
                    <Text variant={TEXT_VARIANTS.Body}>{d.label}</Text>
                  </View>
                ))}
              </View>

              <View style={styles.buttons}>
                <Button
                  size={BUTTON_SIZES.Large}
                  fullWidth
                  label={translate('aiPlan.saveButton')}
                  onPress={handleSave}
                  disabled={saving}
                />
                <Button
                  size={BUTTON_SIZES.Large}
                  variant={BUTTON_VARIANTS.Ghost}
                  fullWidth
                  label={translate('aiPlan.retryButton')}
                  onPress={handleBackToInput}
                  disabled={saving}
                />
              </View>
            </>
          ) : null}
        </ScrollView>
      )}

      <AppModal visible={notice != null} onClose={closeNotice}>
        <View style={styles.notice}>
          <Text variant={TEXT_VARIANTS.Title3} style={styles.noticeText}>
            {notice?.title}
          </Text>
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.noticeText}>
            {notice?.message}
          </Text>
          <Button
            size={BUTTON_SIZES.Large}
            fullWidth
            label={translate('common.ok')}
            onPress={closeNotice}
            style={styles.noticeButton}
          />
        </View>
      </AppModal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[4],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  headerTitle: {
    flexShrink: 1,
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title1,
    lineHeight: theme.font.lineHeights.title1,
    fontWeight: theme.font.weights.medium,
  },
  question: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
    fontWeight: theme.font.weights.medium,
  },
  dayValue: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title2,
    lineHeight: theme.font.lineHeights.title2,
    fontWeight: theme.font.weights.medium,
  },
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  content: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[5],
    paddingBottom: theme.spacing[8],
    flexGrow: 1,
    gap: theme.spacing[5],
  },
  lockContent: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  input: {
    textAlignVertical: 'top',
    paddingVertical: theme.spacing[3],
    lineHeight: 22,
  },
  examples: {
    gap: theme.spacing[4],
  },
  exampleChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: theme.spacing[2],
  },
  chip: {
    paddingHorizontal: theme.spacing[3],
    paddingVertical: theme.spacing[2],
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.outline,
    minHeight: theme.spacing[12],
    justifyContent: 'center',
  },
  chipPressed: {
    opacity: 0.6,
  },
  daysSection: {
    gap: theme.spacing[6],
  },
  daysHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quotaNote: {
    marginTop: 'auto',
    gap: theme.spacing[2],
  },
  generatingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: theme.spacing[2],
  },
  dayList: {
    gap: theme.spacing[2],
  },
  dayRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[2],
  },
  dayNumber: {
    minWidth: 56,
  },
  buttons: {
    gap: theme.spacing[2],
  },
  notice: {
    gap: theme.spacing[3],
  },
  noticeText: {
    textAlign: 'center',
  },
  noticeButton: {
    marginTop: theme.spacing[2],
  },
}));
