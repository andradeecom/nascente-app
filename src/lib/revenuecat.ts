import { z } from 'zod';
import { Platform } from 'react-native';
import Purchases, {
  LOG_LEVEL,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesError,
  type PurchasesOffering,
  type PurchasesPackage,
} from 'react-native-purchases';

import { apiUserId } from '@/lib/api';
import { apiOrigin } from '@/lib/api-config';

export class BillingAccountChanged extends Error {}

export const PRO_ENTITLEMENT = 'pro';

let configured = false;

export function isRevenueCatConfigured(): boolean {
  return configured;
}

export function configureRevenueCat(): void {
  const apiKey =
    Platform.OS === 'ios'
      ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY
      : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;

  if (configured || !apiKey) return;
  Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.WARN);
  Purchases.configure({ apiKey });
  configured = true;
}

// RevenueCat has one native identity. Keep login/logout and store sheets in
// order, even when the previous operation failed or the app account changes.
const customerId = z.uuid();
let queue = Promise.resolve();
let account: { id: string } | null = null;

function enqueue<T>(operation: () => Promise<T>): Promise<T> {
  const result = queue.then(operation);
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

function withCustomer<T>(userId: string, operation: () => Promise<T>): Promise<T> {
  const owner = account;
  return enqueue(async () => {
    if (!configured || !owner || owner !== account || owner.id !== userId) throw new BillingAccountChanged();
    if (!customerId.safeParse(userId).success) throw new Error('BILLING_INVALID_USER');
    try {
      if ((await Purchases.getAppUserID()) !== userId) {
        if (owner !== account) throw new BillingAccountChanged();
        await Purchases.logIn(userId);
        if ((await Purchases.getAppUserID()) !== userId) throw new Error();
      }
    } catch {
      if (owner !== account) throw new BillingAccountChanged();
      throw new Error('BILLING_IDENTIFICATION_FAILED');
    }
    if (owner !== account) throw new BillingAccountChanged();
    const result = await operation().catch((error) => {
      if (owner !== account) throw new BillingAccountChanged();
      throw error;
    });
    if (owner !== account) throw new BillingAccountChanged();
    return result;
  });
}

export async function identifyRevenueCat(userId: string): Promise<void> {
  if (account?.id !== userId) account = { id: userId };
  if (!configured) return;
  await withCustomer(userId, async () => {});
}

export async function resetRevenueCat(): Promise<void> {
  account = null;
  if (configured) await enqueue(() => Purchases.logOut());
}

export async function getCurrentOffering(): Promise<PurchasesOffering | null> {
  if (!configured) return null;
  const offerings = await Purchases.getOfferings();
  return offerings.current;
}

export async function getCustomerInfo(userId: string | null): Promise<CustomerInfo | null> {
  if (!configured || !userId) return null;
  return withCustomer(userId, () => Purchases.getCustomerInfo());
}

// A cached offline profile can exist before the API session is verified.
function withStoreSession(userId: string, operation: () => Promise<CustomerInfo>) {
  return withCustomer(userId, () => {
    if (apiOrigin() && apiUserId() !== userId) throw new Error('BILLING_SESSION_UNVERIFIED');
    return operation();
  });
}

export async function purchasePackage(pkg: PurchasesPackage, userId: string): Promise<CustomerInfo> {
  return withStoreSession(userId, async () => (await Purchases.purchasePackage(pkg)).customerInfo);
}

export async function restorePurchases(userId: string): Promise<CustomerInfo> {
  return withStoreSession(userId, () => Purchases.restorePurchases());
}

export function isProActive(info: CustomerInfo | null | undefined): boolean {
  return !!info && typeof info.entitlements.active[PRO_ENTITLEMENT] !== 'undefined';
}

export function isUserCancelledError(error: unknown): boolean {
  return (error as PurchasesError)?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR;
}

export function addCustomerInfoUpdateListener(listener: (info: CustomerInfo) => void): () => void {
  if (!configured) return () => {};
  Purchases.addCustomerInfoUpdateListener(listener);
  return () => {
    Purchases.removeCustomerInfoUpdateListener(listener);
  };
}
