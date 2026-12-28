import { ActivityIndicator, View, type ViewStyle } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CalendarCheckIcon } from 'phosphor-react-native/src/icons/CalendarCheck';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { PlanDayRow, ProLockCard, ScreenHeader, UpsellModal } from '@/components/organisms';
import type { PlanDayGroup } from '@/types/reading-plans';
import usePlanDetailScreen from './use-plan-detail-screen';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';

const ThemedActivityIndicator = withUnistyles(ActivityIndicator, (theme) => ({ color: theme.colors.semantic.accent }));

export default function PlanDetailScreen() {
  const {
    translate,
    isPro,
    proRequiresAccount,
    handleUpgrade,
    plan,
    days,
    isEnrolled,
    progressPercent,
    isLoading,
    isError,
    isStarting,
    markingDay,
    formatMeta,
    handleStart,
    handleOpenReading,
    handleToggleComplete,
    handleRemove,
    handleBack,
    activeLimit,
    limitModalVisible,
    closeLimitModal,
    handleUpsellCta,
  } = usePlanDetailScreen();

  const listHeader = plan ? (
    <View style={styles.header}>
      <View style={styles.head}>
        <Text variant={TEXT_VARIANTS.Title2}>{plan.title}</Text>
        <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextTertiary}>
          {formatMeta(plan)}
        </Text>
        {plan.description ? (
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.description}>
            {plan.description}
          </Text>
        ) : null}
      </View>

      {isEnrolled ? (
        <View style={styles.progress}>
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${progressPercent}%` } as ViewStyle]} />
          </View>
          <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
            {progressPercent}%
          </Text>
        </View>
      ) : null}
    </View>
  ) : null;

  const listItem = (item: PlanDayGroup) => (
    <PlanDayRow
      item={item}
      isEnrolled={isEnrolled}
      markingDay={markingDay}
      onToggleComplete={handleToggleComplete}
      onOpenReading={handleOpenReading}
    />
  );

  const listFooter = plan ? (
    <View style={styles.footer}>
      {isEnrolled ? (
        <Button
          variant={BUTTON_VARIANTS.Ghost}
          size={BUTTON_SIZES.Large}
          fullWidth
          label={translate('plans.remove.action')}
          onPress={handleRemove}
          style={styles.remove}
        />
      ) : (
        <Button
          size={BUTTON_SIZES.Large}
          fullWidth
          label={translate('plans.start')}
          onPress={handleStart}
          disabled={isStarting}
        />
      )}
    </View>
  ) : null;

  if (!isPro) {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <ScreenHeader title={translate('plans.detailTitle')} onBack={handleBack} />
        <View style={styles.lockContent}>
          <ProLockCard
            icon={CalendarCheckIcon}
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
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScreenHeader title={plan?.title ?? translate('plans.detailTitle')} onBack={handleBack} />

      {isLoading ? (
        <View style={styles.center}>
          <ThemedActivityIndicator size="large" />
        </View>
      ) : isError || !plan ? (
        <View style={styles.center}>
          <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary}>
            {translate('plans.loadError')}
          </Text>
        </View>
      ) : (
        <FlashList<PlanDayGroup>
          data={days}
          keyExtractor={(item) => String(item.day)}
          renderItem={({ item }) => listItem(item)}
          ItemSeparatorComponent={() => <View style={styles.daySeparator} />}
          ListHeaderComponent={listHeader}
          ListFooterComponent={listFooter}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        />
      )}

      <UpsellModal
        visible={limitModalVisible}
        title={translate('plans.limitReached.title')}
        description={translate('plans.limitReached.message', { count: activeLimit })}
        ctaLabel={translate('plans.limitReached.cta')}
        onCta={handleUpsellCta}
        onClose={closeLimitModal}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create((theme) => ({
  safe: {
    flex: 1,
    backgroundColor: theme.colors.semantic.bgPrimary,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[2],
    paddingBottom: theme.spacing[24],
  },
  lockContent: {
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[3],
  },
  header: {
    gap: theme.spacing[5],
    marginBottom: theme.spacing[5],
  },
  head: {
    gap: theme.spacing[2],
  },
  description: {
    marginTop: theme.spacing[1],
  },
  progress: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: theme.spacing[3],
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.bgTertiary,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: theme.radius.full,
    backgroundColor: theme.colors.semantic.accent,
  },
  daySeparator: {
    height: theme.spacing[2],
  },
  footer: {
    marginTop: theme.spacing[5],
  },
  remove: {
    marginTop: theme.spacing[2],
  },
}));
