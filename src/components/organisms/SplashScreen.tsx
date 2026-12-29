import { useEffect, useRef, useState } from 'react';
import { Appearance, Image, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { StyleSheet } from 'react-native-unistyles';
import { colors } from '@/theme/colors';

interface SplashScreenProps {
  onReady?: () => void;
  onFinish?: () => void;
}

// Capture the system appearance before the persisted in-app theme is applied.
const launchTheme = Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

const splashImages = {
  light: require('../../../assets/images/splash-icon.png'),
  dark: require('../../../assets/images/splash-icon-dark.png'),
};

export function SplashScreen({ onReady, onFinish }: SplashScreenProps) {
  const onFinishRef = useRef(onFinish);
  const ready = useRef({ layout: false, image: false, notified: false });
  const screenOpacity = useSharedValue(1);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    onFinishRef.current = onFinish;
  });

  useEffect(() => {
    if (!isReady) return;
    const handleFinish = () => onFinishRef.current?.();
    screenOpacity.value = withDelay(
      1000,
      withTiming(0, { duration: 300, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) scheduleOnRN(handleFinish);
      })
    );
  }, [isReady, screenOpacity]);

  const screenStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value }));
  const notifyReady = (part: 'layout' | 'image') => {
    ready.current[part] = true;
    if (ready.current.layout && ready.current.image && !ready.current.notified) {
      ready.current.notified = true;
      onReady?.();
      setIsReady(true);
    }
  };

  return (
    <Animated.View style={[flexFill, screenStyle]}>
      <View
        style={[styles.container, { backgroundColor: colors[launchTheme].background }]}
        onLayout={() => notifyReady('layout')}
      >
        <Image source={splashImages[launchTheme]} style={styles.mark} onLoadEnd={() => notifyReady('image')} />
      </View>
    </Animated.View>
  );
}

const flexFill = { flex: 1 } as const;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mark: {
    width: 160,
    height: 160,
  },
});
