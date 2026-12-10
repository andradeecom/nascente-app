import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

type SyncMetaState = {
  lastPulledAt: Record<string, string>;
  hasHydrated: boolean;
  getLastPulledAt: (name: string, userId: string) => string | undefined;
  setLastPulledAt: (name: string, userId: string, iso: string) => void;
  clearForUser: (userId: string) => void;
  setHasHydrated: (value: boolean) => void;
};

const metaKey = (name: string, userId: string) => `${name}:${userId}`;

export const useSyncMetaStore = create<SyncMetaState>()(
  persist(
    (set, get) => ({
      lastPulledAt: {},
      hasHydrated: false,
      getLastPulledAt: (name, userId) => get().lastPulledAt[metaKey(name, userId)],
      setLastPulledAt: (name, userId, iso) =>
        set((state) => ({ lastPulledAt: { ...state.lastPulledAt, [metaKey(name, userId)]: iso } })),
      clearForUser: (userId) =>
        set((state) => {
          const suffix = `:${userId}`;
          const next: Record<string, string> = {};
          for (const [key, value] of Object.entries(state.lastPulledAt)) {
            if (!key.endsWith(suffix)) next[key] = value;
          }
          return { lastPulledAt: next };
        }),
      setHasHydrated: (value) => set({ hasHydrated: value }),
    }),
    {
      name: 'nascente-sync-meta',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: ({ lastPulledAt }) => ({ lastPulledAt }),
      onRehydrateStorage: () => (state, error) => {
        if (!error) state?.setHasHydrated(true);
      },
    }
  )
);
