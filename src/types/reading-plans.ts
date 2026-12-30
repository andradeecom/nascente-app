export type PlanCadence = 'daily';
export type UserPlanStatus = 'active' | 'completed' | 'archived';
export type ReadingPlan = {
  cadence: PlanCadence;
  created_at: string;
  description: string | null;
  id: string;
  is_ai_generated: boolean;
  lang: string;
  owner_id: string | null;
  slug: string | null;
  title: string;
  total_days: number;
  updated_at: string;
};
export type ReadingPlanDay = {
  book_id: number | null;
  chapter_end: number | null;
  chapter_start: number | null;
  created_at: string;
  day: number;
  id: string;
  plan_id: string;
  ref_label: string;
  sort_order: number;
};
export type UserReadingPlan = {
  completed_at: string | null;
  created_at: string;
  current_day: number;
  id: string;
  plan_id: string;
  started_at: string;
  status: UserPlanStatus;
  updated_at: string;
  user_id: string;
};
export type UserReadingPlanCompletion = {
  completed_at: string;
  day: number;
  id: string;
  user_id: string;
  user_plan_id: string;
};
export type StartReadingPlanInput = { plan_id: string };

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
