import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type ReviewPromptState = {
  hasRequested: boolean;
  markRequested: () => void;
};

export const useReviewPromptStore = create<ReviewPromptState>()(
  persist(
    (set) => ({
      hasRequested: false,
      markRequested: () => set({ hasRequested: true }),
    }),
    {
      name: 'nascente-review-prompt',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
