import { useCallback, useState } from 'react';
import { useRouter } from 'expo-router';
import Toast from 'react-native-toast-message';
import { useActivePlans, useStartPlan, useSuggestedPlans } from '@/hooks/use-reading-plans';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { useSyncOnFocus } from '@/hooks/use-sync';
import { useTier, useIsPro, useProGate } from '@/hooks/use-profile';
import { useAuthStore } from '@/stores/auth';
import { useTranslate } from '@/i18n';
import { ACTIVE_PLAN_LIMIT, isPlanLimitError } from '@/types/subscription';
import type { PlanCadence, ReadingPlan } from '@/types/reading-plans';

const cadenceKey: Record<PlanCadence, 'plans.cadence.daily'> = {
  daily: 'plans.cadence.daily',
};

export default function usePlansScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isPro = useIsPro();
  const { openPro, requiresAccount } = useProGate();

  const activePlans = useActivePlans();
  const suggestedPlans = useSuggestedPlans();
  const startPlan = useStartPlan();
  const tier = useTier();

  useSyncOnFocus();
  useRefetchOnFocus(activePlans, suggestedPlans);

  const activeLimit = ACTIVE_PLAN_LIMIT[tier];
  const atActiveLimit = (activePlans.data?.length ?? 0) >= activeLimit;

  const [limitModalVisible, setLimitModalVisible] = useState(false);
  const openLimitModal = useCallback(() => setLimitModalVisible(true), []);
  const closeLimitModal = useCallback(() => setLimitModalVisible(false), []);

  const handleUpsellCta = useCallback(() => {
    setLimitModalVisible(false);
    openPro('plans_tab');
  }, [openPro]);

  const formatMeta = useCallback(
    (plan: ReadingPlan) => {
      const duration = translate('plans.duration', { count: plan.total_days });
      const cadence = translate(cadenceKey[plan.cadence]);
      return translate('plans.meta', { duration, cadence });
    },
    [translate]
  );

  const handleStart = useCallback(
    (plan: ReadingPlan) => {
      if (startPlan.isPending) return;
      if (atActiveLimit) {
        openLimitModal();
        return;
      }
      startPlan.mutate(plan, {
        onError: (error) => {
          if (isPlanLimitError(error)) {
            openLimitModal();
          } else {
            Toast.show({ type: 'error', text1: translate('plans.loadError') });
          }
        },
      });
    },
    [startPlan, atActiveLimit, openLimitModal, translate]
  );

  const handleSignIn = useCallback(() => {
    router.push('/register');
  }, [router]);

  const handleUpgrade = useCallback(() => openPro('plans_tab'), [openPro]);

  const handleOpenPlan = useCallback(
    (planId: string) => {
      router.push(`/(tabs)/plans/${planId}`);
    },
    [router]
  );

  const handleCreateWithAi = useCallback(() => {
    router.push('/(tabs)/plans/create');
  }, [router]);

  return {
    translate,
    isAuthenticated,
    isPro,
    activePlans,
    suggestedPlans,
    formatMeta,
    handleStart,
    handleSignIn,
    handleUpgrade,
    proRequiresAccount: requiresAccount,
    handleOpenPlan,
    handleCreateWithAi,
    atActiveLimit,
    activeLimit,
    limitModalVisible,
    closeLimitModal,
    handleUpsellCta,
    isStarting: startPlan.isPending,
    startingPlanId: startPlan.variables?.id ?? null,
  };
}
