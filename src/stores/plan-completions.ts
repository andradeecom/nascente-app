import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { planCompletionKey, type LocalPlanCompletion } from '@/types/reading-plans';

type PlanCompletionsState = {
  byKey: Record<string, LocalPlanCompletion>;
  hasHydrated: boolean;
  add: (userId: string, userPlanId: string, day: number) => void;
  mergeRemote: (userId: string, rows: { userPlanId: string; day: number; completedAt: string }[]) => void;
  purgeUser: (userId: string) => void;
  setHasHydrated: (value: boolean) => void;
};

export const usePlanCompletionsStore = create<PlanCompletionsState>()(
  persist(
    (set, get) => ({
      byKey: {},
      hasHydrated: false,
      add: (userId, userPlanId, day) =>
        set((state) => {
          const key = planCompletionKey(userId, userPlanId, day);
          if (state.byKey[key]) return state;
          const row: LocalPlanCompletion = { userId, userPlanId, day, completedAt: new Date().toISOString() };
          return { byKey: { ...state.byKey, [key]: row } };
        }),
      mergeRemote: (userId, rows) => {
        const { byKey } = get();
        let next = byKey;
        let changed = false;
        for (const r of rows) {
          const key = planCompletionKey(userId, r.userPlanId, r.day);
          if (next[key]) continue;
          if (!changed) next = { ...next };
          next[key] = { userId, userPlanId: r.userPlanId, day: r.day, completedAt: r.completedAt };
          changed = true;
        }
        if (!changed) return;
        set({ byKey: next });
      },
      purgeUser: (userId) =>
        set((state) => {
          const next: Record<string, LocalPlanCompletion> = {};
          let changed = false;
          for (const [key, row] of Object.entries(state.byKey)) {
            if (row.userId === userId) {
              changed = true;
              continue;
            }
            next[key] = row;
          }
          return changed ? { byKey: next } : state;
        }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'nascente-plan-completions',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ byKey }) => ({ byKey }),
      onRehydrateStorage: () => (state, error) => {
        if (!error) state?.setHasHydrated(true);
      },
    }
  )
);

export function completedDaysFor(
  byKey: Record<string, LocalPlanCompletion>,
  userId: string,
  userPlanId: string
): Set<number> {
  const days = new Set<number>();
  for (const row of Object.values(byKey)) {
    if (row.userId === userId && row.userPlanId === userPlanId) days.add(row.day);
  }
  return days;
}
