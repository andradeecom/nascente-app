import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { usePlanEnrollmentsStore, deriveCurrentDay, deriveStatus } from '@/stores/plan-enrollments';
import { usePlanCompletionsStore, completedDaysFor } from '@/stores/plan-completions';
import { enrollmentKey, planCompletionKey, type LocalEnrollment, type UserReadingPlan } from '@/types/reading-plans';
import { syncPages } from './api-sync';

function accept(row: UserReadingPlan, pushed?: LocalEnrollment) {
  const key = enrollmentKey(row.user_id, row.plan_id);
  const { byKey } = usePlanEnrollmentsStore.getState();
  const current = byKey[key];
  if (current?.dirty && current.updatedAt !== pushed?.updatedAt) return;
  // Another device may already have enrolled in this plan.
  if (current && current.id !== row.id) {
    const next = { ...usePlanCompletionsStore.getState().byKey };
    for (const [old, c] of Object.entries(next)) {
      if (c.userId !== row.user_id || c.userPlanId !== current.id) continue;
      delete next[old];
      next[planCompletionKey(c.userId, row.id, c.day)] = { ...c, userPlanId: row.id };
    }
    usePlanCompletionsStore.setState({ byKey: next });
  }
  const incoming: LocalEnrollment = {
    id: row.id,
    userId: row.user_id,
    planId: row.plan_id,
    startedAt: row.started_at,
    createdAt: row.created_at,
    status: row.status,
    updatedAt: row.updated_at,
    dirty: false,
    syncedAt: new Date().toISOString(),
  };
  usePlanEnrollmentsStore.setState({ byKey: { ...byKey, [key]: incoming } });
}

export function syncApiEnrollments(owner: string) {
  const dirty = Object.values(usePlanEnrollmentsStore.getState().byKey).filter((e) => e.userId === owner && e.dirty);
  return syncPages<LocalEnrollment, UserReadingPlan>(
    'plan-enrollments',
    owner,
    dirty,
    (e) => {
      const total = usePlanCatalogStore.getState().plans[e.planId]?.total_days ?? 1;
      const done = completedDaysFor(usePlanCompletionsStore.getState().byKey, owner, e.id);
      const status = deriveStatus(e, done.size, total);
      return {
        id: e.id,
        plan_id: e.planId,
        status,
        current_day: deriveCurrentDay(done, total),
        started_at: e.startedAt,
        completed_at: status === 'completed' ? e.updatedAt : null,
        created_at: e.createdAt,
        restart: e.restart,
      };
    },
    (item, row) => {
      if (item.planId !== row.plan_id) throw new Error('INVALID_ACK');
      accept(row, item);
    },
    (rows) => rows.forEach((row) => accept(row))
  );
}
