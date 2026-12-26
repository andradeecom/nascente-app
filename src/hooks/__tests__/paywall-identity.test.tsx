import * as SecureStore from 'expo-secure-store';
import Toast from 'react-native-toast-message';
import { bindSession } from '@/lib/api';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';
import usePaywallScreen from '@/app/paywall/use-paywall-screen';
import { useQueryClient } from '@tanstack/react-query';
import { profileKeys } from '../use-profile';
import { useIsProRevenueCat } from '../use-revenuecat';
import { configureRevenueCat } from '@/lib/revenuecat';
import { useAuthStore } from '@/stores/auth';
import { createQueryWrapper } from '@/test-utils/query-wrapper';

jest.mock('react-native-toast-message', () => ({ show: jest.fn() }));
jest.mock('@/hooks', () => ({
  ...jest.requireActual('@/hooks/use-revenuecat'),
  useProOfferings: () => ({ data: { annual: { product: { price: 12, currencyCode: 'USD' } } } }),
}));
jest.mock('@/i18n', () => ({ useTranslate: () => (key: string) => key }));
jest.mock('react-native-purchases', () => ({
  __esModule: true,
  default: {
    configure: jest.fn(),
    setLogLevel: jest.fn(),
    logIn: jest.fn(),
    logOut: jest.fn(),
    getAppUserID: jest.fn(),
    addCustomerInfoUpdateListener: jest.fn(),
    removeCustomerInfoUpdateListener: jest.fn(),
    getCustomerInfo: jest.fn(),
    purchasePackage: jest.fn(),
    restorePurchases: jest.fn(),
  },
  LOG_LEVEL: {},
  PURCHASES_ERROR_CODE: { PURCHASE_CANCELLED_ERROR: '1' },
}));

const alice = 'a4d10b58-886e-475d-919c-9928c704dcd2';
const bob = 'bb67764e-3238-4ed8-b12c-d1c330f087a8';
const info = { entitlements: { active: { pro: {} } } } as unknown as CustomerInfo;
const sdk = jest.mocked(Purchases);
let current: string;

function signIn(id: string) {
  bindSession({ id, cookie: 'fixture' });
  useAuthStore.getState().setAuth({ id, email: 'tester@example.test', firstName: 'Test', lastName: '' });
}

beforeEach(() => {
  process.env.EXPO_PUBLIC_API_URL = 'https://api.example.test';
  process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY = 'fixture';
  jest.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, json: async () => ({ tier: 'pro' }) } as Response);
  configureRevenueCat();
  current = '$RCAnonymousID:guest';
  sdk.getAppUserID.mockImplementation(async () => current);
  sdk.logIn.mockImplementation(async (id) => {
    current = id;
    return { customerInfo: info, created: false };
  });
  (sdk.purchasePackage as jest.Mock).mockReset().mockResolvedValue({ customerInfo: info });
  (sdk.restorePurchases as jest.Mock).mockReset().mockResolvedValue(info);
});
afterEach(() => {
  jest.restoreAllMocks();
  bindSession(null);
  useAuthStore.getState().clearAuth();
  delete process.env.EXPO_PUBLIC_API_URL;
  delete process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
});

it.each(['handleSubscribe', 'handleRestore'] as const)(
  'blocks %s on identity failure and retries on the next tap',
  async (action) => {
    sdk.logIn.mockRejectedValueOnce(new Error('offline')).mockRejectedValueOnce(new Error('still offline'));
    signIn(alice);
    const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
    await act(() => result.current[action]());
    expect(sdk.purchasePackage).not.toHaveBeenCalled();
    expect(sdk.restorePurchases).not.toHaveBeenCalled();
    await act(() => result.current[action]());
    expect(current).toBe(alice);
    expect(action === 'handleSubscribe' ? sdk.purchasePackage : sdk.restorePurchases).toHaveBeenCalledTimes(1);
  }
);

it('never carries the previous account entitlement into a new account', async () => {
  (sdk.getCustomerInfo as jest.Mock).mockImplementation(async () =>
    current === alice ? info : { entitlements: { active: {} } }
  );
  signIn(alice);
  const { result } = await renderHook(useIsProRevenueCat, createQueryWrapper());
  await waitFor(() => expect(result.current).toBe(true));
  await act(() => signIn(bob));
  expect(result.current).toBe(false);
  await act(() => sdk.addCustomerInfoUpdateListener.mock.calls.at(-1)![0](info));
  expect(result.current).toBe(false);
});

it.each(['handleSubscribe', 'handleRestore'] as const)(
  'rejects %s if login leaves a different SDK identity',
  async (action) => {
    sdk.logIn.mockImplementation(async () => ({ customerInfo: info, created: false }));
    signIn(alice);
    const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
    await act(() => result.current[action]());
    expect(sdk.purchasePackage).not.toHaveBeenCalled();
    expect(sdk.restorePurchases).not.toHaveBeenCalled();
    expect(result.current.isPurchasing).toBe(false);
  }
);

it.each(['handleSubscribe', 'handleRestore'] as const)(
  'cancels a queued %s if the account switches during identification',
  async (action) => {
    let finish!: () => void;
    const pending = new Promise<void>((resolve) => {
      finish = resolve;
    });
    sdk.logIn.mockImplementationOnce(async (id) => {
      await pending;
      current = id;
      return { customerInfo: info, created: false };
    });
    signIn(alice);
    const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
    expect(sdk.logIn).toHaveBeenCalledWith(alice);
    await act(async () => {
      const operation = result.current[action]();
      signIn(bob);
      finish();
      await operation;
    });
    expect(sdk.purchasePackage).not.toHaveBeenCalled();
    expect(sdk.restorePurchases).not.toHaveBeenCalled();
    await waitFor(() => expect(current).toBe(bob));
  }
);

it('does not open a purchase or restore for a guest', async () => {
  const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
  await act(() => result.current.handleRestore());
  await act(() => result.current.handleSubscribe());
  expect(sdk.purchasePackage).not.toHaveBeenCalled();
  expect(sdk.restorePurchases).not.toHaveBeenCalled();
});

it('rejects a mock account that cannot receive a UUID-based webhook', async () => {
  signIn('mock-user-id');
  const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
  await act(() => result.current.handleRestore());
  await act(() => result.current.handleSubscribe());
  expect(sdk.purchasePackage).not.toHaveBeenCalled();
  expect(sdk.restorePurchases).not.toHaveBeenCalled();
});

it('requires a verified API session matching the restored app account', async () => {
  signIn(alice);
  bindSession(null);
  const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
  await act(() => result.current.handleSubscribe());
  bindSession({ id: bob, cookie: 'fixture' });
  await act(() => result.current.handleRestore());
  expect(sdk.purchasePackage).not.toHaveBeenCalled();
  expect(sdk.restorePurchases).not.toHaveBeenCalled();
  bindSession({ id: alice, cookie: 'fixture' });
  await act(() => result.current.handleRestore());
  expect(sdk.restorePurchases).toHaveBeenCalledTimes(1);
});

it.each(['handleSubscribe', 'handleRestore'] as const)(
  'keeps the original identity during %s and hides stale results after switching',
  async (action) => {
    signIn(alice);
    const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
    const changeAccount = async () => {
      signIn(bob);
      await Promise.resolve();
      expect(current).toBe(alice);
    };
    (sdk.purchasePackage as jest.Mock).mockImplementationOnce(async () => {
      await changeAccount();
      return { customerInfo: info };
    });
    (sdk.restorePurchases as jest.Mock).mockImplementationOnce(async () => {
      await changeAccount();
      throw new Error('offline');
    });
    await act(() => result.current[action]());
    await waitFor(() => expect(current).toBe(bob));
    expect(Toast.show).not.toHaveBeenCalled();
  }
);

it('shares a single refresh for an SDK notification across Pro observers', async () => {
  signIn(alice);
  (sdk.getCustomerInfo as jest.Mock).mockResolvedValue(info);
  const { result } = await renderHook(() => [useIsProRevenueCat(), useIsProRevenueCat()], createQueryWrapper());
  await waitFor(() => expect(result.current).toEqual([true, true]));
  sdk.getCustomerInfo.mockClear();
  await act(() => {
    for (const [notify] of sdk.addCustomerInfoUpdateListener.mock.calls) notify(info);
  });
  expect(sdk.getCustomerInfo).toHaveBeenCalledTimes(1);
});

function usePaywallWithCache() {
  return { ...usePaywallScreen(), cache: useQueryClient() };
}

it.each(['handleSubscribe', 'handleRestore'] as const)(
  'refreshes the API tier after %s using only the verified session',
  async (action) => {
    signIn(alice);
    const { result } = await renderHook(usePaywallWithCache, createQueryWrapper());
    result.current.cache.setQueryData(profileKeys.me, { tier: 'free' });
    await act(() => result.current[action]());
    expect(fetch).toHaveBeenCalledWith(
      'https://api.example.test/v1/me/subscription/reconcile',
      expect.objectContaining({
        method: 'POST',
        headers: expect.objectContaining({ Cookie: 'fixture' }),
        body: undefined,
      })
    );
    await waitFor(() => expect(result.current.cache.getQueryData(profileKeys.me)).toEqual({ tier: 'pro' }));
  }
);

it('discards delayed reconciliation after an account switch', async () => {
  signIn(alice);
  let resolve!: (response: Response) => void;
  jest.mocked(fetch).mockImplementationOnce(
    () =>
      new Promise<Response>((done) => {
        resolve = done;
      })
  );
  const { result } = await renderHook(usePaywallWithCache, createQueryWrapper());
  await act(() => result.current.handleSubscribe());
  expect(fetch).toHaveBeenCalledTimes(1);
  await act(async () => {
    signIn(bob);
    result.current.cache.setQueryData(profileKeys.me, { tier: 'free' });
    resolve({ ok: true, json: async () => ({ tier: 'pro' }) } as Response);
  });
  expect(result.current.cache.getQueryData(profileKeys.me)).toEqual({ tier: 'free' });
});

it('retries a delayed grant without repeating the purchase or showing a failure toast', async () => {
  signIn(alice);
  jest
    .mocked(fetch)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ok: true, json: async () => ({ tier: 'free' }) } as Response);
  const { result } = await renderHook(usePaywallWithCache, createQueryWrapper());
  result.current.cache.setDefaultOptions({ queries: { retryDelay: 1, gcTime: Infinity } });
  await act(() => result.current.handleSubscribe());
  await waitFor(() => expect(result.current.cache.getQueryData(profileKeys.me)).toEqual({ tier: 'pro' }));
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(sdk.purchasePackage).toHaveBeenCalledTimes(1);
  expect(Toast.show).toHaveBeenCalledTimes(1);
  expect(Toast.show).toHaveBeenCalledWith(expect.objectContaining({ type: 'success' }));
});

it('leaves legacy Supabase purchases on their existing webhook flow', async () => {
  delete process.env.EXPO_PUBLIC_API_URL;
  signIn(alice);
  const { result } = await renderHook(usePaywallScreen, createQueryWrapper());
  await act(() => result.current.handleSubscribe());
  expect(sdk.purchasePackage).toHaveBeenCalledTimes(1);
  expect(fetch).not.toHaveBeenCalled();
});

it('reconciles a new purchase even while an empty restore is pending', async () => {
  signIn(alice);
  let resolve!: (response: Response) => void;
  jest.mocked(fetch).mockImplementationOnce(
    () =>
      new Promise<Response>((done) => {
        resolve = done;
      })
  );
  (sdk.restorePurchases as jest.Mock).mockResolvedValueOnce({ entitlements: { active: {} } });
  const { result } = await renderHook(usePaywallWithCache, createQueryWrapper());
  await act(() => result.current.handleRestore());
  await act(() => result.current.handleSubscribe());
  await act(async () => resolve({ ok: true, json: async () => ({ tier: 'free' }) } as Response));
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(result.current.cache.getQueryData(profileKeys.me)).toEqual({ tier: 'pro' });
  expect(useAuthStore.getState().user?.tier).toBe('pro');
  expect(SecureStore.setItemAsync).toHaveBeenLastCalledWith(
    expect.stringMatching(/\.user$/),
    expect.stringContaining('"tier":"pro"')
  );
});
