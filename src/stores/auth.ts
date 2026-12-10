import { create } from 'zustand';
import { supabase } from '@/lib/supabase';
import { identifyRevenueCat, resetRevenueCat } from '@/lib/revenuecat';
import { identifyUser, resetIdentity } from '@/lib/posthog';
import { toAppUser, type AppUser } from '@/types/auth';

let lastRevenueCatUserId: string | null = null;

let lastPostHogUserId: string | null = null;

export function syncRevenueCatIdentity(userId: string | null): void {
  if (userId === lastRevenueCatUserId) return;
  lastRevenueCatUserId = userId;
  if (userId) {
    void identifyRevenueCat(userId).catch(() => {});
  } else {
    void resetRevenueCat().catch(() => {});
  }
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
    set({ user, isAuthenticated: true });
  },

  clearAuth: () => {
    set({ user: null, isAuthenticated: false });
  },

  hydrate: async () => {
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
