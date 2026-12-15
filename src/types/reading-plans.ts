import type { Enums, Tables, TablesInsert } from '@/types/database.types';

export type ReadingPlan = Tables<'reading_plans'>;
export type ReadingPlanDay = Tables<'reading_plan_days'>;
export type UserReadingPlan = Tables<'user_reading_plans'>;
export type UserReadingPlanCompletion = Tables<'user_reading_plan_completions'>;

export type PlanCadence = Enums<'plan_cadence'>;
export type UserPlanStatus = Enums<'user_plan_status'>;

export type StartReadingPlanInput = Pick<TablesInsert<'user_reading_plans'>, 'plan_id'>;

export type ActiveReadingPlan = {
  userPlan: UserReadingPlan;
  plan: ReadingPlan;
  progressPercent: number;
  nextReadingLabel: string | null;
};

export type SuggestedReadingPlan = ReadingPlan;

export type PlanDayGroup = {
  day: number;
  label: string;
  bookId: number | null;
  chapter: number | null;
  chapterEnd: number | null;
  completed: boolean;
};

export type PlanDetail = {
  plan: ReadingPlan;
  days: PlanDayGroup[];
  enrollment: UserReadingPlan | null;
};

export type LocalEnrollment = {
  id: string;
  userId: string;
  planId: string;
  startedAt: string;
  createdAt: string;
  status: UserPlanStatus;
  updatedAt: string;
  restart?: boolean;
  dirty?: boolean;
  syncedAt?: string | null;
};

export type LocalPlanCompletion = {
  userId: string;
  userPlanId: string;
  day: number;
  completedAt: string;
};

export function enrollmentKey(userId: string, planId: string): string {
  return `${userId}:${planId}`;
}

export function planCompletionKey(userId: string, userPlanId: string, day: number): string {
  return `${userId}:${userPlanId}:${day}`;
}
