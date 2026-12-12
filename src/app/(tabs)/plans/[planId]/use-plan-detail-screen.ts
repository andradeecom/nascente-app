import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';
import Toast from 'react-native-toast-message';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useReaderStore } from '@/stores/reader';
import { usePlanReadingStore } from '@/stores/plan-reading';
import { useTranslate } from '@/i18n';
import {
  useActivePlans,
  useArchivePlan,
  useMarkPlanDayComplete,
  usePlanDetail,
  useStartPlan,
  useRefetchOnFocus,
  useSyncOnFocus,
  useTier,
  useIsPro,
  useProGate,
} from '@/hooks';
import { ACTIVE_PLAN_LIMIT, isPlanLimitError } from '@/types/subscription';
import type { PlanCadence, PlanDayGroup, ReadingPlan } from '@/types/reading-plans';

const cadenceKey: Record<PlanCadence, 'plans.cadence.daily'> = {
  daily: 'plans.cadence.daily',
};

export default function usePlanDetailScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const { planId } = useLocalSearchParams<{ planId: string }>();

  const detail = usePlanDetail(planId);
  const activePlans = useActivePlans();
  const startPlan = useStartPlan();
  const markComplete = useMarkPlanDayComplete();
  const archivePlan = useArchivePlan();
  const tier = useTier();
  const isPro = useIsPro();
  const isProRef = useRef(isPro);
  useLayoutEffect(() => {
    isProRef.current = isPro;
  }, [isPro]);
  const { openPro, requiresAccount } = useProGate();

  useSyncOnFocus();
  useRefetchOnFocus(detail, activePlans);

  const activeLimit = ACTIVE_PLAN_LIMIT[tier];
  const atActiveLimit = (activePlans.data?.length ?? 0) >= activeLimit;

  const [limitModalVisible, setLimitModalVisible] = useState(false);
  const openLimitModal = useCallback(() => setLimitModalVisible(true), []);
  const closeLimitModal = useCallback(() => setLimitModalVisible(false), []);

  const handleUpsellCta = useCallback(() => {
    setLimitModalVisible(false);
    openPro('plans_tab');
  }, [openPro]);

  const handleUpgrade = useCallback(() => openPro('plans_tab'), [openPro]);

  const plan = detail.data?.plan ?? null;
  const days = detail.data?.days ?? [];
  const enrollment = detail.data?.enrollment ?? null;
  const isEnrolled = enrollment !== null;

  const completedCount = days.filter((d) => d.completed).length;
  const progressPercent = plan && plan.total_days > 0 ? Math.round((completedCount / plan.total_days) * 100) : 0;

  const formatMeta = useCallback(
    (p: ReadingPlan) =>
      translate('plans.meta', {
        duration: translate('plans.duration', { count: p.total_days }),
        cadence: translate(cadenceKey[p.cadence]),
      }),
    [translate]
  );

  const handleStart = useCallback(() => {
    if (!plan || startPlan.isPending) return;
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
  }, [plan, startPlan, atActiveLimit, openLimitModal, translate]);

  const handleOpenReading = useCallback(
    (day: PlanDayGroup) => {
      if (day.bookId && day.chapter) {
        useReaderStore.getState().setPosition(day.bookId, day.chapter);

        if (enrollment && plan && !day.completed) {
          usePlanReadingStore.getState().startSession({
            userPlanId: enrollment.id,
            planId: plan.id,
            day: day.day,
            totalDays: plan.total_days,
            bookId: day.bookId,
            lastChapter: day.chapterEnd ?? day.chapter,
          });
        }
      }
      router.push('/(tabs)/reader');
    },
    [router, enrollment, plan]
  );

  const handleToggleComplete = useCallback(
    (day: PlanDayGroup) => {
      if (!enrollment || !plan || day.completed || markComplete.isPending) return;
      markComplete.mutate({
        userPlanId: enrollment.id,
        planId: plan.id,
        day: day.day,
        totalDays: plan.total_days,
        source: 'detail',
      });
    },
    [enrollment, plan, markComplete]
  );

  const handleRemove = useCallback(() => {
    if (!enrollment || !plan) return;
    Alert.alert(translate('plans.remove.title'), translate('plans.remove.message'), [
      { text: translate('common.cancel'), style: 'cancel' },
      {
        text: translate('plans.remove.confirm'),
        style: 'destructive',
        onPress: () => {
          if (!isProRef.current) return;
          archivePlan.mutate({ userPlanId: enrollment.id, planId: plan.id }, { onSuccess: () => router.back() });
        },
      },
    ]);
  }, [enrollment, plan, archivePlan, router, translate]);

  const handleBack = () => router.back();

  return {
    translate,
    isPro,
    proRequiresAccount: requiresAccount,
    handleUpgrade,
    plan,
    days,
    isEnrolled,
    progressPercent,
    isLoading: detail.isLoading,
    isError: detail.isError,
    isStarting: startPlan.isPending,
    markingDay: markComplete.isPending ? (markComplete.variables?.day ?? null) : null,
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
  };
}
