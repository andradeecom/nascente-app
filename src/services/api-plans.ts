import { apiRequest } from '@/lib/api';
import type { ReadingPlan, ReadingPlanDay } from '@/types/reading-plans';
import type { AiPlanDay } from '@/types/ai-plan';
type Detail = ReadingPlan & { days: ReadingPlanDay[] };
export async function fetchPlans(owner?: string) {
  const options = { owner, guest: !owner };
  const plans = await apiRequest<ReadingPlan[]>('/plans', options);
  const days: ReadingPlanDay[] = [];
  for (let i = 0; i < plans.length; i += 4) {
    const details = await Promise.all(
      plans.slice(i, i + 4).map((plan) => apiRequest<Detail>('/plans/' + plan.id, options))
    );
    for (const plan of details) days.push(...plan.days);
  }
  return { plans, days };
}
export async function savePlan(
  owner: string,
  body: { title: string; description: string; locale: string; days: (AiPlanDay & { ref_label: string })[] }
) {
  const { days, ...plan } = await apiRequest<Detail>('/plans', { owner, body });
  return { plan, days };
}
