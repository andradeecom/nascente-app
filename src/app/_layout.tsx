import { ReduceMotion } from 'react-native-reanimated';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as NativeSplash from 'expo-splash-screen';
import { getLocales } from 'expo-localization';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet';
import { RootNavigator } from '@/navigator/root-navigator';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { QueryClientProvider } from '@tanstack/react-query';
import Toast from 'react-native-toast-message';
import { PressablesConfig } from 'pressto';
import { PostHogProvider, PostHogErrorBoundary } from 'posthog-react-native';
import { queryClient } from '@/lib/query-client';
import { configureRevenueCat } from '@/lib/revenuecat';
import { configurePostHog, getPostHogClient } from '@/lib/posthog';
import { i18n } from '@/i18n';

i18n.locale = getLocales()[0]?.languageTag || 'pt';
i18n.enableFallback = true;

configureRevenueCat();

configurePostHog();

NativeSplash.preventAutoHideAsync();
NativeSplash.setOptions({ duration: 300, fade: true });

function ToastWithInsets() {
  const insets = useSafeAreaInsets();
  return <Toast topOffset={insets.top} />;
}

export default function RootLayout() {
  const client = getPostHogClient();
  const content = (
    <>
      <BottomSheetModalProvider>
        <RootNavigator />
      </BottomSheetModalProvider>
      <ToastWithInsets />
    </>
  );
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <PressablesConfig
            animationType="spring"
            animationConfig={{ mass: 0.6, damping: 22, stiffness: 350, reduceMotion: ReduceMotion.System }}
            config={{ minScale: 0.94 }}
          >
            <QueryClientProvider client={queryClient}>
              {client ? (
                <PostHogProvider client={client} autocapture={false}>
                  <PostHogErrorBoundary>{content}</PostHogErrorBoundary>
                </PostHogProvider>
              ) : (
                content
              )}
            </QueryClientProvider>
          </PressablesConfig>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
