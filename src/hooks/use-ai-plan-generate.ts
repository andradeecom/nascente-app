import { apiOrigin } from '@/lib/api-config';
import { savePlan } from '@/services/api-plans';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/auth';
import { useReaderStore } from '@/stores/reader';
import { useLocaleStore } from '@/stores/locale';
import { profileKeys } from '@/hooks/use-profile';
import { planKeys } from '@/hooks/use-reading-plans';
import { supabase } from '@/lib/supabase';
import { callAiPlanGenerate } from '@/services/ai-plan';
import { getBookName } from '@/services/bible';
import { syncAll } from '@/services/sync';
import { capture } from '@/lib/posthog';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { usePlanEnrollmentsStore, deriveStatus } from '@/stores/plan-enrollments';
import { usePlanCompletionsStore, completedDaysFor } from '@/stores/plan-completions';
import { ACTIVE_PLAN_LIMIT, PlanLimitError } from '@/types/subscription';
import type { AccountTier } from '@/types/subscription';
import type { AiPlanPreview } from '@/types/ai-plan';
import type { ReadingPlan, ReadingPlanDay } from '@/types/reading-plans';

function refLabel(bookName: string, chapterStart: number, chapterEnd: number): string {
  const chapters = chapterEnd > chapterStart ? `${chapterStart}-${chapterEnd}` : `${chapterStart}`;
  return `${bookName} ${chapters}`.trim();
}

export function useGenerateAiPlan() {
  const locale = useLocaleStore((s) => s.locale) ?? 'pt';

  return useMutation({
    mutationFn: async (vars: { topic: string; days: number }): Promise<AiPlanPreview> => {
      return callAiPlanGenerate({
        topic: vars.topic,
        days: vars.days,
        locale: locale as 'en' | 'es' | 'pt',
      });
    },
    onSuccess: (_preview, vars) => {
      capture('ai_plan_generated', { days: vars.days, has_topic: vars.topic.trim().length > 0 });
    },
  });
}

export function useSaveAiPlan() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const translationId = useReaderStore((s) => s.translationId);

  return useMutation({
    mutationFn: async (preview: AiPlanPreview): Promise<ReadingPlan> => {
      if (!user) throw new Error('Not authenticated');

      const tier = queryClient.getQueryData<{ tier: AccountTier }>(profileKeys.me)?.tier ?? 'free';
      const limit = ACTIVE_PLAN_LIMIT[tier];
      const { plans } = usePlanCatalogStore.getState();
      const completionsByKey = usePlanCompletionsStore.getState().byKey;
      const activeCount = Object.values(usePlanEnrollmentsStore.getState().byKey).filter((e) => {
        if (e.userId !== user.id) return false;
        const total = plans[e.planId]?.total_days ?? 0;
        return deriveStatus(e, completedDaysFor(completionsByKey, user.id, e.id).size, total) === 'active';
      }).length;
      if (activeCount >= limit) throw new PlanLimitError(limit);

      const bookIds = [...new Set(preview.days.map((d) => d.book_id))];
      const nameByBook: Record<number, string> = {};
      await Promise.all(
        bookIds.map(async (id) => {
          nameByBook[id] = await getBookName(translationId, id);
        })
      );

      const locale = useLocaleStore.getState().locale ?? 'pt';
      const { plan, days } = apiOrigin()
        ? await savePlan(user.id, {
            title: preview.title,
            description: preview.description,
            locale,
            days: preview.days.map((d) => ({
              ...d,
              ref_label: refLabel(nameByBook[d.book_id] || '', d.chapter_start, d.chapter_end),
            })),
          })
        : await saveLegacyPlan(user.id, preview, locale, nameByBook);
      usePlanCatalogStore.getState().addOwnPlan(plan as ReadingPlan, days as ReadingPlanDay[]);

      usePlanEnrollmentsStore.getState().start(user.id, plan.id);
      void syncAll(user.id);

      return plan as ReadingPlan;
    },
    onSuccess: (plan) => {
      capture('ai_plan_saved', { days: plan.total_days });
      queryClient.invalidateQueries({ queryKey: planKeys.active });
      queryClient.invalidateQueries({ queryKey: planKeys.suggested });
    },
  });
}

async function saveLegacyPlan(
  owner: string,
  preview: AiPlanPreview,
  locale: string,
  nameByBook: Record<number, string>
) {
  const { data: plan, error: planError } = await supabase
    .from('reading_plans')
    .insert({
      owner_id: owner,
      title: preview.title,
      description: preview.description || null,
      lang: locale,
      total_days: preview.totalDays,
      is_ai_generated: true,
    })
    .select()
    .single();
  if (planError || !plan) throw planError ?? new Error('Failed to create plan');

  const dayRows = preview.days.map((d) => ({
    plan_id: plan.id,
    day: d.day,
    ref_label: refLabel(nameByBook[d.book_id] || '', d.chapter_start, d.chapter_end),
    book_id: d.book_id,
    chapter_start: d.chapter_start,
    chapter_end: d.chapter_end,
    sort_order: 0,
  }));
  const { data: days, error: daysError } = await supabase.from('reading_plan_days').insert(dayRows).select();
  if (daysError || !days) {
    await supabase.from('reading_plans').delete().eq('id', plan.id);
    throw daysError ?? new Error('Failed to create plan days');
  }

  return { plan, days };
}
