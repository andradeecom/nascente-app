import { useReadingProgressStore } from '@/stores/reading-progress';
import { apiOrigin } from '@/lib/api-config';
import { queryClient } from '@/lib/query-client';
import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { identifyRevenueCat, resetRevenueCat } from '@/lib/revenuecat';
import { identifyUser, resetIdentity } from '@/lib/posthog';
import { toAppUser, type AppUser } from '@/types/auth';

let revenueCatSync: { userId: string | null } | undefined = { userId: null };

let lastPostHogUserId: string | null = null;

export function syncRevenueCatIdentity(userId: string | null): void {
  if (revenueCatSync?.userId === userId) return;
  const attempt = { userId };
  revenueCatSync = attempt;
  const pending = userId ? identifyRevenueCat(userId) : resetRevenueCat();
  void pending.catch(() => {
    // Don't suppress retries or invalidate a later account's successful login.
    if (revenueCatSync === attempt) revenueCatSync = undefined;
  });
}

export function syncPostHogIdentity(userId: string | null): void {
  if (userId === lastPostHogUserId) return;
  lastPostHogUserId = userId;
  if (userId) {
    identifyUser(userId);
  } else {
    resetIdentity();
  }
}

function switchProgress(owner: string | null) {
  const store = useReadingProgressStore;
  if (store.persist.hasHydrated()) store.getState().switchOwner(owner);
  else {
    const unsubscribe = store.persist.onFinishHydration((state) => {
      unsubscribe();
      state.switchOwner(useAuthStore.getState().user?.id ?? null);
    });
  }
}

type AuthState = {
  user: AppUser | null;
  isAuthenticated: boolean;
  isHydrated: boolean;
  setAuth: (user: AppUser) => void;
  clearAuth: () => void;
  hydrate: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  isHydrated: false,

  setAuth: (user: AppUser) => {
    if (apiOrigin()) {
      const previous = useAuthStore.getState().user?.id;
      if (previous && previous !== user.id) queryClient.clear();
      switchProgress(user.id);
      syncPostHogIdentity(user.id);
    }
    syncRevenueCatIdentity(user.id);
    set({ user, isAuthenticated: true });
  },

  clearAuth: () => {
    syncRevenueCatIdentity(null);
    if (apiOrigin()) switchProgress(null);
    set({ user: null, isAuthenticated: false });
  },

  hydrate: async () => {
    if (apiOrigin()) {
      const clear = () => {
        switchProgress(null);
        set({ user: null, isAuthenticated: false });
        queryClient.clear();
        syncRevenueCatIdentity(null);
        syncPostHogIdentity(null);
      };
      try {
        const { restoreSession } = await import('@/lib/api-auth');
        const user = await restoreSession(clear);
        if (user) useAuthStore.getState().setAuth(user);
        else clear();
      } catch {
        clear();
      } finally {
        set({ isHydrated: true });
      }
      return;
    }
    const { data } = await supabase.auth.getSession();
    const sessionUser = data.session?.user;

    if (sessionUser) {
      set({ user: toAppUser(sessionUser), isAuthenticated: true, isHydrated: true });
      syncRevenueCatIdentity(sessionUser.id);
      syncPostHogIdentity(sessionUser.id);
    } else {
      set({ isHydrated: true });
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        set({ user: toAppUser(session.user), isAuthenticated: true });
        syncRevenueCatIdentity(session.user.id);
        syncPostHogIdentity(session.user.id);
      } else {
        set({ user: null, isAuthenticated: false });
        syncRevenueCatIdentity(null);
        syncPostHogIdentity(null);
      }
    });
  },
}));
