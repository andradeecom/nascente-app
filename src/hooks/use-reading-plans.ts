import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { profileKeys } from '@/hooks/use-profile';
import { syncAll } from '@/services/sync';
import { usePlanCatalogStore, getCuratedPlans } from '@/stores/plan-catalog';
import {
  usePlanEnrollmentsStore,
  deriveCurrentDay,
  deriveProgressPercent,
  deriveStatus,
} from '@/stores/plan-enrollments';
import { usePlanCompletionsStore, completedDaysFor } from '@/stores/plan-completions';
import { ACTIVE_PLAN_LIMIT, PlanLimitError } from '@/types/subscription';
import type { AccountTier } from '@/types/subscription';
import { capture } from '@/lib/posthog';
import type { PlanCompletionSource } from '@/types/analytics';
import { enrollmentKey } from '@/types/reading-plans';
import type {
  ActiveReadingPlan,
  LocalEnrollment,
  PlanDayGroup,
  PlanDetail,
  ReadingPlan,
  ReadingPlanDay,
  SuggestedReadingPlan,
  UserPlanStatus,
  UserReadingPlan,
} from '@/types/reading-plans';

export const planKeys = {
  all: ['plans'] as const,
  active: ['plans', 'active'] as const,
  suggested: ['plans', 'suggested'] as const,
  detail: (planId: string) => ['plans', 'detail', planId] as const,
};

function toUserReadingPlan(
  e: LocalEnrollment,
  currentDay: number,
  status: UserPlanStatus,
  completedAt: string | null
): UserReadingPlan {
  return {
    id: e.id,
    user_id: e.userId,
    plan_id: e.planId,
    status,
    current_day: currentDay,
    started_at: e.startedAt,
    completed_at: completedAt,
    created_at: e.createdAt,
    updated_at: e.updatedAt,
  };
}

function nextReadingLabel(days: ReadingPlanDay[] | undefined, day: number): string | null {
  if (!days) return null;
  const lead = days.find((d) => d.day === day && d.sort_order === 0);
  return lead?.ref_label ?? null;
}

function enrollmentFor(userId: string, planId: string): LocalEnrollment | undefined {
  return usePlanEnrollmentsStore.getState().byKey[enrollmentKey(userId, planId)];
}

export function useActivePlans() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: planKeys.active,
    enabled: isAuthenticated && !!userId,
    queryFn: async (): Promise<ActiveReadingPlan[]> => {
      const uid = userId as string;
      const { plans, daysByPlan } = usePlanCatalogStore.getState();
      const completionsByKey = usePlanCompletionsStore.getState().byKey;

      return Object.values(usePlanEnrollmentsStore.getState().byKey)
        .filter((e) => e.userId === uid)
        .flatMap((e): ActiveReadingPlan[] => {
          const plan = plans[e.planId];
          if (!plan || (plan.owner_id !== null && plan.owner_id !== uid)) return [];
          const done = completedDaysFor(completionsByKey, uid, e.id);
          const status = deriveStatus(e, done.size, plan.total_days);
          if (status !== 'active') return [];

          const currentDay = deriveCurrentDay(done, plan.total_days);
          return [
            {
              userPlan: toUserReadingPlan(e, currentDay, 'active', null),
              plan,
              progressPercent: deriveProgressPercent(done.size, plan.total_days),
              nextReadingLabel: nextReadingLabel(daysByPlan[e.planId], currentDay),
            },
          ];
        })
        .sort((a, b) => b.userPlan.started_at.localeCompare(a.userPlan.started_at));
    },
    staleTime: 1000 * 60,
  });
}

export function useSuggestedPlans() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: planKeys.suggested,
    enabled: isAuthenticated && !!userId,
    queryFn: async (): Promise<SuggestedReadingPlan[]> => {
      const uid = userId as string;
      const { plans } = usePlanCatalogStore.getState();
      const enrollments = usePlanEnrollmentsStore.getState().byKey;

      return getCuratedPlans(plans).filter((p) => {
        const e = enrollments[enrollmentKey(uid, p.id)];
        return !e || e.status === 'archived';
      });
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useStartPlan() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async (plan: ReadingPlan): Promise<UserReadingPlan> => {
      if (!user) throw new Error('Not authenticated');

      if (plan.owner_id !== null && plan.owner_id !== user.id) throw new Error('Plan not found in catalog');
      const existing = enrollmentFor(user.id, plan.id);
      if (existing && existing.status !== 'archived') {
        const done = completedDaysFor(usePlanCompletionsStore.getState().byKey, user.id, existing.id);
        return toUserReadingPlan(
          existing,
          deriveCurrentDay(done, plan.total_days),
          deriveStatus(existing, done.size, plan.total_days),
          null
        );
      }
      const tier = queryClient.getQueryData<{ tier: AccountTier }>(profileKeys.me)?.tier ?? 'free';
      const limit = ACTIVE_PLAN_LIMIT[tier];

      const { plans } = usePlanCatalogStore.getState();
      const completionsByKey = usePlanCompletionsStore.getState().byKey;
      const activeCount = Object.values(usePlanEnrollmentsStore.getState().byKey).filter((e) => {
        if (e.userId !== user.id || e.planId === plan.id) return false;
        const total = plans[e.planId]?.total_days ?? 0;
        return deriveStatus(e, completedDaysFor(completionsByKey, user.id, e.id).size, total) === 'active';
      }).length;
      if (activeCount >= limit) {
        capture('plan_limit_reached', { limit, tier });
        throw new PlanLimitError(limit);
      }

      const row = usePlanEnrollmentsStore.getState().start(user.id, plan.id);
      capture('plan_started', {
        plan_id: plan.id,
        is_ai_generated: plan.is_ai_generated ?? false,
        total_days: plan.total_days,
      });
      void syncAll(user.id);
      return toUserReadingPlan(row, 1, 'active', null);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: planKeys.active });
      queryClient.invalidateQueries({ queryKey: planKeys.suggested });
    },
  });
}

export function usePlanDetail(planId: string | undefined) {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const userId = useAuthStore((state) => state.user?.id);

  return useQuery({
    queryKey: [...planKeys.detail(planId ?? ''), userId],
    enabled: isAuthenticated && !!planId && !!userId,
    queryFn: async (): Promise<PlanDetail> => {
      const id = planId as string;
      const uid = userId as string;
      const { plans, daysByPlan } = usePlanCatalogStore.getState();
      const plan = plans[id];
      if (!plan || (plan.owner_id !== null && plan.owner_id !== uid)) throw new Error('Plan not found in catalog');

      const local = enrollmentFor(uid, id);
      const enrollment = local && local.status !== 'archived' ? local : undefined;

      const done = enrollment
        ? completedDaysFor(usePlanCompletionsStore.getState().byKey, uid, enrollment.id)
        : new Set<number>();

      const enrollmentVm = enrollment
        ? toUserReadingPlan(
            enrollment,
            deriveCurrentDay(done, plan.total_days),
            deriveStatus(enrollment, done.size, plan.total_days),
            null
          )
        : null;

      return {
        plan,
        days: groupPlanDays(daysByPlan[id] ?? [], done),
        enrollment: enrollmentVm,
      };
    },
    staleTime: 1000 * 60,
  });
}

export function useMarkPlanDayComplete() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async (vars: {
      userPlanId: string;
      planId: string;
      day: number;
      totalDays: number;
      source: PlanCompletionSource;
    }): Promise<{ finished: boolean }> => {
      if (!user) throw new Error('Not authenticated');

      usePlanCompletionsStore.getState().add(user.id, vars.userPlanId, vars.day);

      const done = completedDaysFor(usePlanCompletionsStore.getState().byKey, user.id, vars.userPlanId);
      const finished = done.size >= vars.totalDays;
      if (finished) usePlanEnrollmentsStore.getState().markComplete(user.id, vars.planId);

      capture('plan_day_completed', { plan_id: vars.planId, day: vars.day, source: vars.source });
      if (finished) capture('plan_finished', { plan_id: vars.planId, total_days: vars.totalDays });

      void syncAll(user.id);
      return { finished };
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: planKeys.active });
      queryClient.invalidateQueries({ queryKey: planKeys.detail(vars.planId) });
    },
  });
}

export function useArchivePlan() {
  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);

  return useMutation({
    mutationFn: async (vars: { userPlanId: string; planId: string }) => {
      if (!user) throw new Error('Not authenticated');
      usePlanEnrollmentsStore.getState().archive(user.id, vars.planId);
      capture('plan_archived', { plan_id: vars.planId });
      void syncAll(user.id);
    },
    onSuccess: (_data, vars) => {
      queryClient.invalidateQueries({ queryKey: planKeys.active });
      queryClient.invalidateQueries({ queryKey: planKeys.suggested });
      queryClient.invalidateQueries({ queryKey: planKeys.detail(vars.planId) });
    },
  });
}

function groupPlanDays(rows: ReadingPlanDay[], completed: Set<number>): PlanDayGroup[] {
  const byDay = new Map<number, ReadingPlanDay[]>();
  for (const row of rows) {
    const list = byDay.get(row.day) ?? [];
    list.push(row);
    byDay.set(row.day, list);
  }

  return [...byDay.entries()]
    .sort(([a], [b]) => a - b)
    .map(([day, readings]) => {
      const sorted = [...readings].sort((a, b) => a.sort_order - b.sort_order);
      const lead = sorted[0];
      return {
        day,
        label: sorted.map((r) => r.ref_label).join(' · '),
        bookId: lead?.book_id ?? null,
        chapter: lead?.chapter_start ?? null,
        chapterEnd: lead?.chapter_end ?? lead?.chapter_start ?? null,
        completed: completed.has(day),
      };
    });
}
