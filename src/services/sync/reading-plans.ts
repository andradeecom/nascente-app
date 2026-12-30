import { fetchPlans } from '@/services/api-plans';
import { syncSet } from './api-sync';
import { syncApiEnrollments } from './api-enrollments';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { usePlanCompletionsStore } from '@/stores/plan-completions';
import type { SyncResult } from './types';

export async function syncPlanCatalog(userId?: string): Promise<SyncResult> {
  try {
    const { plans, days } = await fetchPlans(userId);
    usePlanCatalogStore.getState().replaceCatalog(plans, days);
    return { pushed: 0, pulled: plans.length + days.length, errored: false };
  } catch {
    return { pushed: 0, pulled: 0, errored: true };
  }
}

export async function syncEnrollments(userId: string): Promise<SyncResult> {
  return syncApiEnrollments(userId);
}

export async function syncPlanCompletions(userId: string): Promise<SyncResult> {
  const changes = Object.values(usePlanCompletionsStore.getState().byKey)
    .filter((c) => c.userId === userId)
    .map((c) => ({ user_plan_id: c.userPlanId, day: c.day }));
  return syncSet<{ user_plan_id: string; day: number; completed_at: string }>(
    'plan-completions',
    userId,
    changes,
    (rows) =>
      usePlanCompletionsStore.getState().mergeRemote(
        userId,
        rows.map((r) => ({ userPlanId: r.user_plan_id, day: r.day, completedAt: r.completed_at }))
      )
  );
}
