import { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import type { PurchasesPackage } from 'react-native-purchases';
import { useTranslate } from '@/i18n';
import { useProOfferings, revenueCatKeys } from '@/hooks';
import {
  BillingAccountChanged,
  isProActive,
  isUserCancelledError,
  purchasePackage,
  restorePurchases,
} from '@/lib/revenuecat';
import { capture } from '@/lib/posthog';
import { profileKeys } from '@/hooks/use-profile';
import { saveReconciledTier } from '@/lib/api-snapshot';
import { apiOrigin } from '@/lib/api-config';
import { apiRequest, apiUserId, ApiError } from '@/lib/api';
import { useAuthStore } from '@/stores/auth';
import { DEFAULT_PRO_OFFER, type AccountTier, type ProBillingCycle } from '@/types/subscription';
import type { PaywallOffer } from '@/components/organisms';

const TERMS_URL = process.env.EXPO_PUBLIC_TERMS_URL || 'https://nascente.app/terms';
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL || 'https://nascente.app/privacy';

function formatMonthlyEquivalent(annualPrice: number, currencyCode: string): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency: currencyCode }).format(annualPrice / 12);
}

let latestReconciliation = 0;

// A completed store transaction must never be reported as a failed purchase
// because RevenueCat or the API is still catching up.
async function reconcileSubscription(cache: QueryClient, owner: string, expectsPro: boolean) {
  if (!apiOrigin()) return;
  const attempt = ++latestReconciliation;
  const isCurrent = () =>
    attempt === latestReconciliation && apiUserId() === owner && useAuthStore.getState().user?.id === owner;
  try {
    const tier = await cache.fetchQuery({
      queryKey: ['subscription-reconcile', owner, attempt],
      gcTime: 0,
      staleTime: 0,
      retry: (count, error) => count < 2 && isCurrent() && (!(error instanceof ApiError) || error.status >= 500),
      queryFn: async () => {
        if (!isCurrent()) throw new BillingAccountChanged();
        const result = await apiRequest<{ tier: AccountTier }>('/me/subscription/reconcile', { method: 'POST', owner });
        if (expectsPro && result.tier !== 'pro') throw new Error('ENTITLEMENT_PENDING');
        return result.tier;
      },
    });
    if (!isCurrent()) return;
    await cache.cancelQueries({ queryKey: profileKeys.me });
    const user = useAuthStore.getState().user;
    if (!isCurrent() || !user) return;
    cache.setQueryData(profileKeys.me, { tier });
    const updated = { ...user, tier };
    useAuthStore.setState({ user: updated });
    await saveReconciledTier(updated);
  } catch {
    // The webhook or a subsequent profile read can still confirm the change.
    if (isCurrent()) void cache.invalidateQueries({ queryKey: profileKeys.me });
  }
}

export default function usePaywallScreen() {
  const translate = useTranslate();
  const router = useRouter();
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => (s.isAuthenticated ? s.user?.id : undefined));

  const { data: offering } = useProOfferings();
  const [selectedCycle, setSelectedCycle] = useState<ProBillingCycle>(DEFAULT_PRO_OFFER);
  const [isPurchasing, setIsPurchasing] = useState(false);

  const packages = useMemo<Record<ProBillingCycle, PurchasesPackage | null>>(
    () => ({
      annual: offering?.annual ?? null,
      monthly: offering?.monthly ?? null,
    }),
    [offering]
  );

  const offers = useMemo<PaywallOffer[]>(
    () => [
      {
        cycle: 'annual',
        label: translate('paywall.plans.annual.label'),
        price: packages.annual?.product.priceString ?? translate('paywall.plans.annual.price'),
        period: translate('paywall.plans.annual.period'),
        caption: packages.annual
          ? translate('paywall.plans.annual.captionEquivalent', {
              price: formatMonthlyEquivalent(packages.annual.product.price, packages.annual.product.currencyCode),
            })
          : translate('paywall.plans.annual.caption'),
        badge: translate('paywall.plans.annual.badge'),
      },
      {
        cycle: 'monthly',
        label: translate('paywall.plans.monthly.label'),
        price: packages.monthly?.product.priceString ?? translate('paywall.plans.monthly.price'),
        period: translate('paywall.plans.monthly.period'),
        caption: translate('paywall.plans.monthly.caption'),
      },
    ],
    [translate, packages]
  );

  const features = useMemo(
    () => [
      translate('paywall.features.ai'),
      translate('paywall.features.plans'),
      translate('paywall.features.sync'),
      translate('paywall.features.highlights'),
      translate('paywall.features.notes'),
    ],
    [translate]
  );

  const selectedOffer = offers.find((o) => o.cycle === selectedCycle) ?? offers[0];
  const ctaLabel = translate('paywall.cta', {
    price: selectedOffer.price,
    period: selectedOffer.period,
  });

  useEffect(() => {
    capture('paywall_viewed');
  }, []);

  const handleSelectCycle = useCallback((cycle: ProBillingCycle) => {
    setSelectedCycle(cycle);
    capture('paywall_plan_selected', { cycle });
  }, []);

  const handleClose = useCallback(() => router.back(), [router]);

  const handleSubscribe = useCallback(async () => {
    if (isPurchasing) return;
    if (!userId) {
      router.replace('/register');
      return;
    }
    const pkg = packages[selectedCycle];
    if (!pkg) {
      Toast.show({ type: 'error', text1: translate('paywall.purchaseError') });
      return;
    }
    setIsPurchasing(true);
    capture('purchase_started', {
      cycle: selectedCycle,
      price: pkg.product.price,
      currency: pkg.product.currencyCode,
    });
    try {
      const customerInfo = await purchasePackage(pkg, userId);
      queryClient.setQueryData(revenueCatKeys.customerInfo(userId), customerInfo);
      void reconcileSubscription(queryClient, userId, isProActive(customerInfo));
      if (isProActive(customerInfo)) {
        capture('purchase_completed', {
          cycle: selectedCycle,
          price: pkg.product.price,
          currency: pkg.product.currencyCode,
        });
        Toast.show({ type: 'success', text1: translate('paywall.purchaseSuccess') });
        router.back();
      }
    } catch (e) {
      if (e instanceof BillingAccountChanged) return;
      if (isUserCancelledError(e)) {
        capture('purchase_cancelled', { cycle: selectedCycle });
      } else {
        capture('purchase_failed', {
          cycle: selectedCycle,
          reason: e instanceof Error ? e.message : 'unknown',
        });
        Toast.show({ type: 'error', text1: translate('paywall.purchaseError') });
      }
    } finally {
      setIsPurchasing(false);
    }
  }, [isPurchasing, userId, packages, selectedCycle, queryClient, router, translate]);

  const handleRestore = useCallback(async () => {
    if (isPurchasing) return;
    if (!userId) {
      router.replace('/register');
      return;
    }
    setIsPurchasing(true);
    try {
      const customerInfo = await restorePurchases(userId);
      queryClient.setQueryData(revenueCatKeys.customerInfo(userId), customerInfo);
      void reconcileSubscription(queryClient, userId, isProActive(customerInfo));
      const hadEntitlement = isProActive(customerInfo);
      capture('purchase_restored', { had_entitlement: hadEntitlement });
      if (hadEntitlement) {
        Toast.show({ type: 'success', text1: translate('paywall.restoreSuccess') });
        router.back();
      } else {
        Toast.show({ type: 'info', text1: translate('paywall.restoreNone') });
      }
    } catch (e) {
      if (e instanceof BillingAccountChanged) return;
      Toast.show({ type: 'error', text1: translate('paywall.purchaseError') });
    } finally {
      setIsPurchasing(false);
    }
  }, [isPurchasing, userId, queryClient, router, translate]);

  const handleTerms = useCallback(() => {
    Linking.openURL(TERMS_URL);
  }, []);

  const handlePrivacy = useCallback(() => {
    Linking.openURL(PRIVACY_URL);
  }, []);

  return {
    translate,
    offers,
    features,
    selectedCycle,
    setSelectedCycle: handleSelectCycle,
    ctaLabel,
    isPurchasing,
    handleClose,
    handleSubscribe,
    handleRestore,
    handleTerms,
    handlePrivacy,
  };
}
