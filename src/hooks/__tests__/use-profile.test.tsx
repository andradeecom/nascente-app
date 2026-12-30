import { act, renderHook, waitFor } from '@testing-library/react-native';
import { createQueryWrapper } from '@/test-utils/query-wrapper';
import { useIsPro, useProGate, useTier } from '../use-profile';
import { useIsProRevenueCat } from '../use-revenuecat';
import { useAuthStore } from '@/stores/auth';
import { apiRequest } from '@/lib/api';
import { capture } from '@/lib/posthog';

jest.mock('@/lib/api', () => ({ apiRequest: jest.fn(), apiUserId: jest.fn() }));

jest.mock('../use-revenuecat', () => ({
  useIsProRevenueCat: jest.fn(() => false),
}));

const mockedIsProRevenueCat = useIsProRevenueCat as jest.MockedFunction<typeof useIsProRevenueCat>;
const mockedPush = jest.fn();

jest.mock('expo-router', () => ({
  useRouter: () => ({ push: mockedPush }),
}));

function mockProfileRow(row: { tier: 'free' | 'pro' } | null, error: unknown = null) {
  if (error) (apiRequest as jest.Mock).mockRejectedValue(error);
  else (apiRequest as jest.Mock).mockResolvedValue(row ?? { tier: 'free' });
}

function signIn() {
  useAuthStore.setState({
    user: { id: 'user-1', email: 'edu@example.com', firstName: 'E', lastName: 'A' },
    isAuthenticated: true,
  });
}

function signOut() {
  useAuthStore.setState({ user: null, isAuthenticated: false });
}

beforeEach(() => {
  signOut();
  (apiRequest as jest.Mock).mockReset();
  mockedIsProRevenueCat.mockReturnValue(false);
  mockedPush.mockClear();
  (capture as jest.Mock).mockClear();
});

describe('useTier', () => {
  it('returns the server tier for a signed-in user', async () => {
    signIn();
    mockProfileRow({ tier: 'pro' });

    const { result } = await renderHook(() => useTier(), createQueryWrapper());

    await waitFor(() => expect(result.current).toBe('pro'));
  });

  it('defaults to free for a guest (query disabled, never fetches)', async () => {
    mockProfileRow({ tier: 'pro' });

    const { result } = await renderHook(() => useTier(), createQueryWrapper());

    expect(result.current).toBe('free');
    expect(apiRequest).not.toHaveBeenCalled();
  });

  it('degrades to free when the profile row is missing', async () => {
    signIn();
    mockProfileRow(null);

    const { result } = await renderHook(() => useTier(), createQueryWrapper());

    await waitFor(() => expect(result.current).toBe('free'));
  });

  it('stays free while the query is still loading', async () => {
    signIn();
    (apiRequest as jest.Mock).mockReturnValue(new Promise(() => {}));

    const { result } = await renderHook(() => useTier(), createQueryWrapper());

    expect(result.current).toBe('free');
  });
});

describe('useIsPro', () => {
  it('is false for a free user with no RevenueCat entitlement', async () => {
    signIn();
    mockProfileRow({ tier: 'free' });

    const { result } = await renderHook(() => useIsPro(), createQueryWrapper());

    await waitFor(() => expect(result.current).toBe(false));
  });

  it('is true when profiles.tier is pro (server-authoritative backstop)', async () => {
    signIn();
    mockProfileRow({ tier: 'pro' });

    const { result } = await renderHook(() => useIsPro(), createQueryWrapper());

    await waitFor(() => expect(result.current).toBe(true));
  });

  it('is true from RevenueCat alone, before the webhook has flipped the tier', async () => {
    signIn();
    mockProfileRow({ tier: 'free' });
    mockedIsProRevenueCat.mockReturnValue(true);

    const { result } = await renderHook(() => useIsPro(), createQueryWrapper());

    expect(result.current).toBe(true);
  });

  it('is true from RevenueCat even when the profile query fails', async () => {
    signIn();
    mockProfileRow(null, new Error('network'));
    mockedIsProRevenueCat.mockReturnValue(true);

    const { result } = await renderHook(() => useIsPro(), createQueryWrapper());

    expect(result.current).toBe(true);
  });

  it('is false for a guest even if RevenueCat reports an entitlement', async () => {
    mockedIsProRevenueCat.mockReturnValue(false);

    const { result } = await renderHook(() => useIsPro(), createQueryWrapper());

    expect(result.current).toBe(false);
  });
});

describe('useProGate', () => {
  it('routes a signed-in user to the paywall', async () => {
    signIn();

    const { result } = await renderHook(() => useProGate(), createQueryWrapper());
    result.current.openPro('study_tab');

    expect(mockedPush).toHaveBeenCalledWith('/paywall');
  });

  it('routes a GUEST to register, never the paywall', async () => {
    const { result } = await renderHook(() => useProGate(), createQueryWrapper());
    result.current.openPro('study_tab');

    expect(mockedPush).toHaveBeenCalledWith('/register');
    expect(mockedPush).not.toHaveBeenCalledWith('/paywall');
  });

  it('reports requiresAccount so callers can disclose it up front', async () => {
    const guest = await renderHook(() => useProGate(), createQueryWrapper());
    expect(guest.result.current.requiresAccount).toBe(true);

    await act(async () => signIn());

    expect(guest.result.current.requiresAccount).toBe(false);
  });

  it('captures pro_gate_hit with the source — the whole upsell funnel', async () => {
    signIn();

    const { result } = await renderHook(() => useProGate(), createQueryWrapper());
    result.current.openPro('translation_picker');

    expect(capture).toHaveBeenCalledWith('pro_gate_hit', {
      source: 'translation_picker',
      requires_account: false,
    });
  });

  it('marks the capture requires_account for a guest', async () => {
    const { result } = await renderHook(() => useProGate(), createQueryWrapper());
    result.current.openPro('plans_tab');

    expect(capture).toHaveBeenCalledWith('pro_gate_hit', {
      source: 'plans_tab',
      requires_account: true,
    });
  });
});
