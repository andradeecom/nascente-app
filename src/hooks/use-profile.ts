import { apiOrigin } from '@/lib/api-config';
import { apiRequest } from '@/lib/api';
import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/auth';
import { useIsProRevenueCat } from '@/hooks/use-revenuecat';
import { capture } from '@/lib/posthog';
import type { AccountTier } from '@/types/subscription';
import type { ProGateSource } from '@/types/analytics';

export const profileKeys = {
  all: ['profile'] as const,
  me: ['profile', 'me'] as const,
};

export function useProfile() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const user = useAuthStore((state) => state.user);

  return useQuery({
    queryKey: profileKeys.me,
    initialData: apiOrigin() && user?.tier ? { tier: user.tier } : undefined,
    initialDataUpdatedAt: 0,
    enabled: isAuthenticated && !!user,
    queryFn: async (): Promise<{ tier: AccountTier }> => {
      if (apiOrigin()) return apiRequest<{ tier: AccountTier }>('/me/subscription', { owner: user!.id });
      const { data, error } = await supabase.from('profiles').select('tier').eq('id', user!.id).maybeSingle();

      if (error) throw error;
      return { tier: data?.tier ?? 'free' };
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useTier(): AccountTier {
  return useProfile().data?.tier ?? 'free';
}

export function useIsPro(): boolean {
  const isProRevenueCat = useIsProRevenueCat();
  const tier = useTier();
  return isProRevenueCat || tier === 'pro';
}

export function useProGate() {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const openPro = useCallback(
    (source: ProGateSource) => {
      capture('pro_gate_hit', { source, requires_account: !isAuthenticated });
      router.push(isAuthenticated ? '/paywall' : '/register');
    },
    [router, isAuthenticated]
  );

  return { openPro, requiresAccount: !isAuthenticated };
}
