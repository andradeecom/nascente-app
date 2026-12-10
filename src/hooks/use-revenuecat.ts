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
  customerInfo: ['revenuecat', 'customerInfo'] as const,
  offerings: ['revenuecat', 'offerings'] as const,
};

export function useCustomerInfo() {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id) ?? null;
  const enabled = isRevenueCatConfigured() && userId != null;

  const query = useQuery({
    queryKey: revenueCatKeys.customerInfo,
    enabled,
    queryFn: (): Promise<CustomerInfo | null> => getCustomerInfo(),
    staleTime: 1000 * 60 * 5,
  });

  useEffect(() => {
    if (!enabled) return;
    return addCustomerInfoUpdateListener((info) => {
      queryClient.setQueryData(revenueCatKeys.customerInfo, info);
    });
  }, [enabled, queryClient]);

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
