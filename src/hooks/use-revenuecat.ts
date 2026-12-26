import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import type { CustomerInfo, PurchasesOffering } from 'react-native-purchases';
import {
  addCustomerInfoUpdateListener,
  getCurrentOffering,
  getCustomerInfo,
  isProActive,
  isRevenueCatConfigured,
} from '@/lib/revenuecat';
import { useAuthStore } from '@/stores/auth';

export const revenueCatKeys = {
  all: ['revenuecat'] as const,
  customerInfo: (userId: string | null) => ['revenuecat', 'customerInfo', userId] as const,
  offerings: ['revenuecat', 'offerings'] as const,
};

export function useCustomerInfo() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id) ?? null;
  const enabled = isRevenueCatConfigured() && userId != null;

  const query = useQuery({
    queryKey: revenueCatKeys.customerInfo(userId),
    enabled,
    queryFn: (): Promise<CustomerInfo | null> => getCustomerInfo(userId),
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!enabled) return;
    // A delayed SDK callback can belong to a previous account. Re-read under the current identity.
    return addCustomerInfoUpdateListener(() => {
      void queryClient.invalidateQueries({ queryKey: revenueCatKeys.customerInfo(userId) }, { cancelRefetch: false });
    });
  }, [enabled, queryClient, userId]);

  return query;
}

export function useIsProRevenueCat(): boolean {
  return isProActive(useCustomerInfo().data);
}

export function useProOfferings() {
  const enabled = isRevenueCatConfigured();

  return useQuery({
    queryKey: revenueCatKeys.offerings,
    enabled,
    queryFn: (): Promise<PurchasesOffering | null> => getCurrentOffering(),
    staleTime: 1000 * 60 * 30,
  });
}
