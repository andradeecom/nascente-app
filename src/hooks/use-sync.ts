import { apiOrigin } from '@/lib/api-config';
import { apiUserId } from '@/lib/api';
import { useCallback, useEffect } from 'react';
import { AppState } from 'react-native';
import { useFocusEffect } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import NetInfo from '@react-native-community/netinfo';
import { useAuthStore } from '@/stores/auth';
import { useHighlightsStore } from '@/stores/highlights';
import { useBookmarksStore } from '@/stores/bookmarks';
import { useNotesStore } from '@/stores/notes';
import { useReadingProgressStore } from '@/stores/reading-progress';
import { usePlanCatalogStore } from '@/stores/plan-catalog';
import { usePlanEnrollmentsStore } from '@/stores/plan-enrollments';
import { usePlanCompletionsStore } from '@/stores/plan-completions';
import { useSyncMetaStore } from '@/services/sync/sync-meta';
import { syncAll } from '@/services/sync';
import { profileKeys } from '@/hooks/use-profile';
import { planKeys } from '@/hooks/use-reading-plans';

const DEBOUNCE_MS = 3000;

export function useSync(): void {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id) ?? null;
  const hlHydrated = useHighlightsStore((s) => s.hasHydrated);
  const bmHydrated = useBookmarksStore((s) => s.hasHydrated);
  const noteHydrated = useNotesStore((s) => s.hasHydrated);
  const progressHydrated = useReadingProgressStore((s) => s.hasHydrated);
  const catalogHydrated = usePlanCatalogStore((s) => s.hasHydrated);
  const enrollmentsHydrated = usePlanEnrollmentsStore((s) => s.hasHydrated);
  const completionsHydrated = usePlanCompletionsStore((s) => s.hasHydrated);
  const metaHydrated = useSyncMetaStore((s) => s.hasHydrated);

  const ready =
    userId != null &&
    hlHydrated &&
    bmHydrated &&
    noteHydrated &&
    progressHydrated &&
    catalogHydrated &&
    enrollmentsHydrated &&
    completionsHydrated &&
    metaHydrated;

  useEffect(() => {
    if (!ready || userId == null) return;

    let debounce: ReturnType<typeof setTimeout> | undefined;
    let wasConnected = true;
    let disposed = false;

    const run = () => {
      void syncAll(userId);
    };
    const runDebounced = () => {
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(run, DEBOUNCE_MS);
    };

    const refresh = async () => {
      if (apiOrigin() && useAuthStore.getState().user?.id === userId) {
        const { profile, reconnect } = await import('@/lib/api-auth');
        if (disposed || useAuthStore.getState().user?.id !== userId) return;
        const user = apiUserId() ? await profile(userId).catch(() => null) : await reconnect(userId);
        if (user && useAuthStore.getState().user?.id === userId) {
          useAuthStore.getState().setAuth(user);
          if (user.tier) queryClient.setQueryData(profileKeys.me, { tier: user.tier });
        }
      }
      if (!disposed) runDebounced();
    };
    if (!apiOrigin() || apiUserId()) run();

    const appStateSub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh();
    });

    const netSub = NetInfo.addEventListener((state) => {
      const connected = state.isConnected === true;
      if (connected && (!wasConnected || (apiOrigin() && !apiUserId()))) void refresh();
      wasConnected = connected;
    });

    const onByKeyChange = (next: { byKey: unknown }, prev: { byKey: unknown }) => {
      if (next.byKey !== prev.byKey) runDebounced();
    };
    const onProgressChange = (
      next: { readChapters: unknown; readDays: unknown },
      prev: { readChapters: unknown; readDays: unknown }
    ) => {
      if (next.readChapters !== prev.readChapters || next.readDays !== prev.readDays) runDebounced();
    };
    const invalidatePlans = () => {
      queryClient.invalidateQueries({ queryKey: planKeys.all });
    };
    const onEnrollmentsChange = (next: { byKey: unknown }, prev: { byKey: unknown }) => {
      if (next.byKey === prev.byKey) return;
      invalidatePlans();
      runDebounced();
    };
    const onCompletionsChange = (next: { byKey: unknown }, prev: { byKey: unknown }) => {
      if (next.byKey === prev.byKey) return;
      invalidatePlans();
      runDebounced();
    };
    const onCatalogChange = (next: { plans: unknown }, prev: { plans: unknown }) => {
      if (next.plans !== prev.plans) invalidatePlans();
    };
    const storeSubs = [
      useHighlightsStore.subscribe(onByKeyChange),
      useBookmarksStore.subscribe(onByKeyChange),
      useNotesStore.subscribe(onByKeyChange),
      useReadingProgressStore.subscribe(onProgressChange),
      usePlanEnrollmentsStore.subscribe(onEnrollmentsChange),
      usePlanCompletionsStore.subscribe(onCompletionsChange),
      usePlanCatalogStore.subscribe(onCatalogChange),
    ];

    return () => {
      disposed = true;
      if (debounce) clearTimeout(debounce);
      appStateSub.remove();
      netSub();
      for (const unsub of storeSubs) unsub();
    };
  }, [ready, userId, queryClient]);
}

export function useSyncOnFocus(): void {
  const userId = useAuthStore((s) => s.user?.id) ?? null;

  useFocusEffect(
    useCallback(() => {
      if (userId != null) void syncAll(userId);
    }, [userId])
  );
}
