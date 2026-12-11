import { identifyRevenueCat, resetRevenueCat } from '@/lib/revenuecat';
import { identifyUser, resetIdentity } from '@/lib/posthog';

jest.mock('@/lib/revenuecat', () => ({
  identifyRevenueCat: jest.fn().mockResolvedValue(undefined),
  resetRevenueCat: jest.fn().mockResolvedValue(undefined),
}));

type AuthModule = typeof import('../auth');

function freshAuthModule(): AuthModule {
  let mod!: AuthModule;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    mod = require('../auth');
  });
  return mod;
}

describe('syncRevenueCatIdentity', () => {
  it('identifies on first call for a user', () => {
    freshAuthModule().syncRevenueCatIdentity('user-1');

    expect(identifyRevenueCat).toHaveBeenCalledWith('user-1');
  });

  it('does NOT re-identify on repeated calls with the same user', () => {
    const { syncRevenueCatIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncRevenueCatIdentity('user-1');
    syncRevenueCatIdentity('user-1');

    expect(identifyRevenueCat).toHaveBeenCalledTimes(1);
  });

  it('re-identifies when the user actually changes (account switch)', () => {
    const { syncRevenueCatIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncRevenueCatIdentity('user-2');

    expect(identifyRevenueCat).toHaveBeenNthCalledWith(1, 'user-1');
    expect(identifyRevenueCat).toHaveBeenNthCalledWith(2, 'user-2');
  });

  it('resets exactly ONCE on sign-out, even when called repeatedly', () => {
    const { syncRevenueCatIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncRevenueCatIdentity(null);
    syncRevenueCatIdentity(null);

    expect(resetRevenueCat).toHaveBeenCalledTimes(1);
  });

  it('does not reset when no user was ever identified', () => {
    freshAuthModule().syncRevenueCatIdentity(null);

    expect(resetRevenueCat).not.toHaveBeenCalled();
  });

  it('identifies again after a sign-out / sign-in cycle', () => {
    const { syncRevenueCatIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncRevenueCatIdentity(null);
    syncRevenueCatIdentity('user-1');

    expect(identifyRevenueCat).toHaveBeenCalledTimes(2);
  });

  it('swallows SDK failures so they never block auth state updates', async () => {
    (identifyRevenueCat as jest.Mock).mockRejectedValueOnce(new Error('network'));

    expect(() => freshAuthModule().syncRevenueCatIdentity('user-1')).not.toThrow();
    await Promise.resolve();
  });
});

describe('syncPostHogIdentity', () => {
  it('identifies on first call and dedupes repeats', () => {
    const { syncPostHogIdentity } = freshAuthModule();

    syncPostHogIdentity('user-1');
    syncPostHogIdentity('user-1');

    expect(identifyUser).toHaveBeenCalledTimes(1);
    expect(identifyUser).toHaveBeenCalledWith('user-1');
  });

  it('resets identity once on sign-out', () => {
    const { syncPostHogIdentity } = freshAuthModule();

    syncPostHogIdentity('user-1');
    syncPostHogIdentity(null);
    syncPostHogIdentity(null);

    expect(resetIdentity).toHaveBeenCalledTimes(1);
  });

  it('uses its own guard, independent of the RevenueCat one', () => {
    const { syncRevenueCatIdentity, syncPostHogIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncPostHogIdentity('user-1');

    expect(identifyRevenueCat).toHaveBeenCalledTimes(1);
    expect(identifyUser).toHaveBeenCalledTimes(1);
  });

  it('sends the same distinct id to both, so revenue and product events join', () => {
    const { syncRevenueCatIdentity, syncPostHogIdentity } = freshAuthModule();

    syncRevenueCatIdentity('user-1');
    syncPostHogIdentity('user-1');

    expect(identifyRevenueCat).toHaveBeenCalledWith('user-1');
    expect(identifyUser).toHaveBeenCalledWith('user-1');
  });
});
