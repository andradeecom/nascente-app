import { useMemo } from 'react';
import { View } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { StyleSheet, withUnistyles } from 'react-native-unistyles';
import { CalendarCheckIcon } from 'phosphor-react-native/src/icons/CalendarCheck';
import { AiActionIcon } from '@/components/atoms/action-icons';
import { Button, SafeAreaView, TEXT_COLORS, TEXT_VARIANTS, Text } from '@/components/atoms';
import { BUTTON_SIZES, BUTTON_VARIANTS } from '@/components/atoms/Button';
import { ActivePlanCard, ProLockCard, SuggestedPlanCard, UpsellModal } from '@/components/organisms';
import type { ActiveReadingPlan, SuggestedReadingPlan } from '@/types/reading-plans';
import usePlansScreen from './use-plans-screen';

const UniAi = withUnistyles(AiActionIcon, (theme) => ({ color: theme.colors.semantic.accent }));

type ListItem =
  | { type: 'header'; key: string; title: string }
  | { type: 'empty'; key: string; message: string }
  | { type: 'active'; key: string; plan: ActiveReadingPlan }
  | { type: 'suggested'; key: string; plan: SuggestedReadingPlan };

export default function PlansScreen() {
  const {
    translate,
    isPro,
    activePlans,
    suggestedPlans,
    formatMeta,
    handleStart,
    handleUpgrade,
    proRequiresAccount,
    handleOpenPlan,
    handleCreateWithAi,
    startingPlanId,
    activeLimit,
    limitModalVisible,
    closeLimitModal,
    handleUpsellCta,
  } = usePlansScreen();

  const items = useMemo<ListItem[]>(() => {
    const active = activePlans.data ?? [];
    const suggested = suggestedPlans.data ?? [];
    const list: ListItem[] = [];
    list.push({ type: 'header', key: 'active-header', title: translate('plans.activeSection') });
    if (active.length > 0) {
      active.forEach((plan) => list.push({ type: 'active', key: `active-${plan.userPlan.id}`, plan }));
    } else {
      list.push({
        type: 'empty',
        key: 'active-empty',
        message: activePlans.isError ? translate('plans.loadError') : translate('plans.emptyActive'),
      });
    }
    list.push({ type: 'header', key: 'suggested-header', title: translate('plans.suggestedSection') });
    if (suggested.length > 0) {
      suggested.forEach((plan) => list.push({ type: 'suggested', key: `suggested-${plan.id}`, plan }));
    } else {
      list.push({
        type: 'empty',
        key: 'suggested-empty',
        message: suggestedPlans.isError ? translate('plans.loadError') : translate('plans.emptySuggested'),
      });
    }
    return list;
  }, [activePlans.data, activePlans.isError, suggestedPlans.data, suggestedPlans.isError, translate]);

  if (!isPro) {
    return (
      <SafeAreaView edges={['top']} style={styles.safe}>
        <View style={styles.content}>
          <Text style={styles.title}>{translate('plans.title')}</Text>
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

  const listHeader = (
    <View style={styles.listHeader}>
      <Text style={styles.title}>{translate('plans.title')}</Text>
      <Button
        variant={BUTTON_VARIANTS.Pro}
        size={BUTTON_SIZES.Medium}
        label={translate('aiPlan.createButton')}
        icon={<UniAi size={18} />}
        onPress={handleCreateWithAi}
      />
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <FlashList
        data={items}
        keyExtractor={(item) => item.key}
        renderItem={({ item }) => {
          switch (item.type) {
            case 'header':
              return (
                <View style={styles.sectionHeader}>
                  <Text variant={TEXT_VARIANTS.Caption} color={TEXT_COLORS.TextSecondary}>
                    {item.title}
                  </Text>
                </View>
              );
            case 'empty':
              return (
                <Text variant={TEXT_VARIANTS.Callout} color={TEXT_COLORS.TextSecondary} style={styles.empty}>
                  {item.message}
                </Text>
              );
            case 'active':
              return (
                <ActivePlanCard
                  plan={item.plan}
                  nextLabel={translate('plans.next')}
                  onPress={() => handleOpenPlan(item.plan.plan.id)}
                />
              );
            case 'suggested':
              return (
                <SuggestedPlanCard
                  plan={item.plan}
                  meta={formatMeta(item.plan)}
                  startLabel={translate('plans.start')}
                  onStart={() => handleStart(item.plan)}
                  onPress={() => handleOpenPlan(item.plan.id)}
                  loading={startingPlanId === item.plan.id}
                />
              );
          }
        }}
        getItemType={(item) => item.type}
        ListHeaderComponent={listHeader}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
      />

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
  content: {
    padding: theme.spacing[5],
    gap: theme.spacing[6],
  },
  listHeader: {
    gap: theme.spacing[3],
    paddingHorizontal: theme.spacing[5],
    paddingTop: theme.spacing[6],
    paddingBottom: theme.spacing[5],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colors.semantic.bgTertiary,
  },
  listContent: {
    paddingBottom: theme.spacing[24],
  },
  empty: { paddingHorizontal: theme.spacing[5], paddingVertical: theme.spacing[4] },
  sectionHeader: {
    paddingHorizontal: theme.spacing[5],
    paddingVertical: theme.spacing[2],
    backgroundColor: theme.colors.semantic.bgSecondary,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: theme.colors.semantic.bgTertiary,
  },
  title: {
    fontFamily: theme.typography.reader.families.editorial,
    fontSize: theme.font.sizes.title1,
    lineHeight: theme.font.lineHeights.title1,
    fontWeight: theme.font.weights.medium,
  },
}));
