import NetInfo from '@react-native-community/netinfo';

jest.mock('@react-native-community/netinfo', () => ({ addEventListener: jest.fn() }));
jest.mock('expo/metro-config', () => ({ getDefaultConfig: () => ({ resolver: { assetExts: [] } }) }));

it('resolves the Better Auth network listener on cold start and releases it on cleanup', () => {
  const { resolver } = jest.requireActual('../../../metro.config');
  const context = {
    originModulePath: (require as unknown as { resolve(name: string): string }).resolve('@better-auth/expo/client'),
    resolveRequest: jest.fn(),
  };
  const { filePath } = resolver.resolveRequest(context, 'expo-network', 'ios');
  const remove = jest.fn();
  jest.mocked(NetInfo.addEventListener).mockReturnValue(remove);
  const listener = jest.fn();
  const subscription = jest.requireActual(filePath).addNetworkStateListener(listener);
  const [notify] = jest.mocked(NetInfo.addEventListener).mock.calls[0];
  notify({ isConnected: true, isInternetReachable: null } as Parameters<typeof notify>[0]);
  notify({ isConnected: true, isInternetReachable: false } as Parameters<typeof notify>[0]);
  expect(listener.mock.calls).toEqual([[{ isInternetReachable: true }], [{ isInternetReachable: false }]]);
  subscription.remove();
  expect(remove).toHaveBeenCalledTimes(1);
  resolver.resolveRequest({ ...context, originModulePath: 'other.js' }, 'expo-network', 'ios');
  expect(context.resolveRequest).toHaveBeenCalledTimes(1);
});
