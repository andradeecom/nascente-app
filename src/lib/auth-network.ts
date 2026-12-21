import NetInfo from '@react-native-community/netinfo';

// NetInfo may still be checking reachability when a connection first appears.
export function addNetworkStateListener(listener: (state: { isInternetReachable: boolean }) => void) {
  const remove = NetInfo.addEventListener(({ isConnected, isInternetReachable }) => {
    listener({ isInternetReachable: isInternetReachable ?? isConnected ?? true });
  });
  return { remove };
}
