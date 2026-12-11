import { create } from 'zustand';

export type PlanReadingSession = {
  userPlanId: string;
  planId: string;
  day: number;
  totalDays: number;
  bookId: number;
  lastChapter: number;
};

type PlanReadingState = {
  session: PlanReadingSession | null;
  startSession: (session: PlanReadingSession) => void;
  clearSession: () => void;
};

export const usePlanReadingStore = create<PlanReadingState>((set) => ({
  session: null,
  startSession: (session) => set({ session }),
  clearSession: () => set({ session: null }),
}));
