import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ReadingPlan, ReadingPlanDay } from '@/types/reading-plans';

type PlanCatalogState = {
  plans: Record<string, ReadingPlan>;
  daysByPlan: Record<string, ReadingPlanDay[]>;
  hasHydrated: boolean;
  replaceCatalog: (plans: ReadingPlan[], days: ReadingPlanDay[]) => void;
  purgeUser: (owner: string) => void;
  addOwnPlan: (plan: ReadingPlan, days: ReadingPlanDay[]) => void;
  setHasHydrated: (value: boolean) => void;
};

export const usePlanCatalogStore = create<PlanCatalogState>()(
  persist(
    (set) => ({
      plans: {},
      daysByPlan: {},
      hasHydrated: false,
      replaceCatalog: (plans, days) =>
        set((state) => {
          const incomingIds = new Set(plans.map((p) => p.id));
          const plansById: Record<string, ReadingPlan> = {};
          const daysByPlan: Record<string, ReadingPlanDay[]> = {};
          for (const [id, plan] of Object.entries(state.plans)) {
            if (plan.owner_id !== null && !incomingIds.has(id)) {
              plansById[id] = plan;
              if (state.daysByPlan[id]) daysByPlan[id] = state.daysByPlan[id];
            }
          }
          for (const plan of plans) plansById[plan.id] = plan;
          for (const day of days) (daysByPlan[day.plan_id] ??= []).push(day);
          return { plans: plansById, daysByPlan };
        }),
      purgeUser: (owner) =>
        set((state) => {
          const plans = { ...state.plans };
          const daysByPlan = { ...state.daysByPlan };
          for (const plan of Object.values(plans)) {
            if (plan.owner_id !== owner) continue;
            delete plans[plan.id];
            delete daysByPlan[plan.id];
          }
          return { plans, daysByPlan };
        }),
      addOwnPlan: (plan, days) =>
        set((state) => ({
          plans: { ...state.plans, [plan.id]: plan },
          daysByPlan: { ...state.daysByPlan, [plan.id]: [...days].sort((a, b) => a.day - b.day) },
        })),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'nascente-plan-catalog',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ plans, daysByPlan }) => ({ plans, daysByPlan }),
      onRehydrateStorage: () => (state, error) => {
        if (!error) state?.setHasHydrated(true);
      },
    }
  )
);

export function getCuratedPlans(plans: Record<string, ReadingPlan>): ReadingPlan[] {
  return Object.values(plans)
    .filter((p) => p.owner_id === null)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));
}
