import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  FeGaussianBlur,
  Filter,
  G,
  LinearGradient,
  Path,
  RadialGradient,
  Rect,
  Stop,
} from 'react-native-svg';
import { StyleSheet } from 'react-native-unistyles';
import { Card } from '@/components/molecules';
import { useThemeStore } from '@/stores/theme';
import { typography } from '@/theme/typography';

export type TimeOfDay = 'morning' | 'noon' | 'night';

type WelcomeHeaderProps = {
  greeting: string;
  subtitle: string;
  timeOfDay: TimeOfDay;
};

const SCENE_WIDTH = 400;
const SCENE_HEIGHT = 200;
const CARD_HEIGHT = 168;

type ScenePalette = {
  skyTop: string;
  skyBottom: string;
  hillBack: string;
  hillFront: string;
  body: string;
  bodyGlow: string;
  cloud: string;
};

type SceneKind = 'light' | 'sepia' | 'dark';

function sceneKind(themeName: string): SceneKind {
  if (themeName === 'dark') return 'dark';
  if (themeName === 'sepia') return 'sepia';
  return 'light';
}

const PALETTES: Record<SceneKind, Record<TimeOfDay, ScenePalette>> = {
  light: {
    morning: {
      skyTop: '#C7D8E4',
      skyBottom: '#E9E4D2',
      hillBack: '#7E9179',
      hillFront: '#4F6B52',
      body: '#F2C94C',
      bodyGlow: '#F7D874',
      cloud: '#FFFFFF',
    },
    noon: {
      skyTop: '#BFD6E8',
      skyBottom: '#D7E3E9',
      hillBack: '#7E9179',
      hillFront: '#4F6B52',
      body: '#F2C94C',
      bodyGlow: '#F8DE7E',
      cloud: '#FFFFFF',
    },
    night: {
      skyTop: '#2E3C55',
      skyBottom: '#3A4A63',
      hillBack: '#33463A',
      hillFront: '#22331F',
      body: '#F4EAC4',
      bodyGlow: '#FBF3D4',
      cloud: '#F4F1E6',
    },
  },
  sepia: {
    morning: {
      skyTop: '#DAD3B8',
      skyBottom: '#E6DEC4',
      hillBack: '#8A9679',
      hillFront: '#4F6B52',
      body: '#EBC65B',
      bodyGlow: '#F3D77C',
      cloud: '#F7F2E4',
    },
    noon: {
      skyTop: '#D5CFB2',
      skyBottom: '#E3DCC1',
      hillBack: '#8A9679',
      hillFront: '#4F6B52',
      body: '#EBC65B',
      bodyGlow: '#F3DA84',
      cloud: '#F7F2E4',
    },
    night: {
      skyTop: '#3A3428',
      skyBottom: '#4A4234',
      hillBack: '#3E4632',
      hillFront: '#2A3020',
      body: '#F0E4BE',
      bodyGlow: '#F8EFCE',
      cloud: '#EDE7D3',
    },
  },
  dark: {
    morning: {
      skyTop: '#2A3341',
      skyBottom: '#33302B',
      hillBack: '#38493A',
      hillFront: '#233524',
      body: '#E7C25A',
      bodyGlow: '#F0D278',
      cloud: '#3C4551',
    },
    noon: {
      skyTop: '#28303C',
      skyBottom: '#2C333B',
      hillBack: '#38493A',
      hillFront: '#233524',
      body: '#E7C25A',
      bodyGlow: '#F0D682',
      cloud: '#3A424E',
    },
    night: {
      skyTop: '#1B2536',
      skyBottom: '#212B3D',
      hillBack: '#233524',
      hillFront: '#16210F',
      body: '#EBE0BE',
      bodyGlow: '#F5EDD2',
      cloud: '#E7E1CE',
    },
  },
};

const BODY_X: Record<TimeOfDay, number> = {
  morning: 96,
  noon: 200,
  night: 300,
};
const BODY_Y = 60;
const BODY_R = 26;

const STARS = [
  { x: 42, y: 44, r: 1.6, delay: 0 },
  { x: 96, y: 30, r: 1.2, delay: 600 },
  { x: 150, y: 52, r: 1.4, delay: 1100 },
  { x: 128, y: 90, r: 1, delay: 300 },
  { x: 220, y: 40, r: 1.3, delay: 900 },
  { x: 250, y: 74, r: 1, delay: 1500 },
  { x: 190, y: 96, r: 1.2, delay: 400 },
  { x: 336, y: 118, r: 1.4, delay: 1300 },
  { x: 360, y: 58, r: 1, delay: 700 },
];

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

function crescentPath(cx: number, cy: number, r: number) {
  const top = `${cx} ${cy - r}`;
  const bottom = `${cx} ${cy + r}`;
  const innerR = r * 1.35;
  return [`M ${top}`, `A ${r} ${r} 0 1 1 ${bottom}`, `A ${innerR} ${innerR} 0 0 0 ${top}`, 'Z'].join(' ');
}

function TwinkleStar({ x, y, r, delay, color }: { x: number; y: number; r: number; delay: number; color: string }) {
  const opacity = useSharedValue(0.2);

  useEffect(() => {
    opacity.value = withDelay(
      delay,
      withRepeat(withTiming(1, { duration: 1400, easing: Easing.inOut(Easing.quad) }), -1, true)
    );
    return () => cancelAnimation(opacity);
  }, [opacity, delay]);

  const animatedProps = useAnimatedProps(() => ({ opacity: opacity.value }));

  return <AnimatedCircle cx={x} cy={y} r={r} fill={color} animatedProps={animatedProps} />;
}

export function WelcomeHeader({ greeting, subtitle, timeOfDay }: WelcomeHeaderProps) {
  const themeName = useThemeStore((s) => s.theme);
  const palette = PALETTES[sceneKind(themeName)][timeOfDay];
  const isNight = timeOfDay === 'night';
  const bodyX = BODY_X[timeOfDay];

  const bob = useSharedValue(0);
  useEffect(() => {
    bob.value = withRepeat(withTiming(1, { duration: 3600, easing: Easing.inOut(Easing.sin) }), -1, true);
    return () => cancelAnimation(bob);
  }, [bob]);

  const bobStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -3 + bob.value * 6 }],
  }));

  return (
    <Card style={styles.card}>
      <Svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
        preserveAspectRatio="xMidYMid slice"
        style={sceneFill}
      >
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={palette.skyTop} />
            <Stop offset="1" stopColor={palette.skyBottom} />
          </LinearGradient>
          <Filter id="cloudBlur" x="-50%" y="-50%" width="200%" height="200%">
            <FeGaussianBlur stdDeviation="9" />
          </Filter>
        </Defs>

        <Rect x="0" y="0" width={SCENE_WIDTH} height={SCENE_HEIGHT} fill="url(#sky)" />

        {!isNight && (
          <>
            <G filter="url(#cloudBlur)" opacity={0.7}>
              <Ellipse cx={92} cy={54} rx={40} ry={13} fill={palette.cloud} />
              <Ellipse cx={116} cy={50} rx={26} ry={11} fill={palette.cloud} />
              <Ellipse cx={70} cy={58} rx={22} ry={10} fill={palette.cloud} />
            </G>
            <G filter="url(#cloudBlur)" opacity={0.55}>
              <Ellipse cx={306} cy={82} rx={44} ry={13} fill={palette.cloud} />
              <Ellipse cx={330} cy={78} rx={24} ry={10} fill={palette.cloud} />
            </G>
          </>
        )}

        {isNight &&
          STARS.map((s, i) => <TwinkleStar key={i} x={s.x} y={s.y} r={s.r} delay={s.delay} color={palette.cloud} />)}

        <Path
          d={`M0 ${SCENE_HEIGHT} L0 116 C 70 108, 150 128, 230 122 S 360 104, ${SCENE_WIDTH} 118 L${SCENE_WIDTH} ${SCENE_HEIGHT} Z`}
          fill={palette.hillBack}
        />
        <Path
          d={`M0 ${SCENE_HEIGHT} L0 104 C 80 100, 150 138, 250 150 S 350 140, ${SCENE_WIDTH} 146 L${SCENE_WIDTH} ${SCENE_HEIGHT} Z`}
          fill={palette.hillFront}
        />
      </Svg>

      <Animated.View style={[sceneFill, bobStyle]} pointerEvents="none">
        <Svg
          width="100%"
          height="100%"
          viewBox={`0 0 ${SCENE_WIDTH} ${SCENE_HEIGHT}`}
          preserveAspectRatio="xMidYMid slice"
        >
          <Defs>
            <RadialGradient id="glow" cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={palette.bodyGlow} stopOpacity={0.55} />
              <Stop offset="1" stopColor={palette.bodyGlow} stopOpacity={0} />
            </RadialGradient>
          </Defs>

          <Circle cx={bodyX} cy={BODY_Y} r={BODY_R * 2.1} fill="url(#glow)" />

          {isNight ? (
            <Path d={crescentPath(bodyX, BODY_Y, BODY_R)} fill={palette.body} />
          ) : (
            <Circle cx={bodyX} cy={BODY_Y} r={BODY_R} fill={palette.body} />
          )}
        </Svg>
      </Animated.View>

      <View style={styles.copy} pointerEvents="none">
        <Animated.Text style={titleText}>{greeting}</Animated.Text>
        <Animated.Text style={subtitleText}>{subtitle}</Animated.Text>
      </View>
    </Card>
  );
}

const sceneFill = {
  ...StyleSheet.absoluteFillObject,
} as const;

const TEXT_SHADOW = {
  textShadowColor: 'rgba(0,0,0,0.35)',
  textShadowOffset: { width: 0, height: 1 },
  textShadowRadius: 4,
} as const;

const titleText = {
  fontFamily: typography.reader.families.serif,
  fontSize: 28,
  fontWeight: '700',
  lineHeight: 34,
  color: '#FFFFFF',
  ...TEXT_SHADOW,
} as const;

const subtitleText = {
  fontFamily: typography.reader.families.sans,
  fontSize: 15,
  lineHeight: 20,
  color: 'rgba(255,255,255,0.88)',
  ...TEXT_SHADOW,
} as const;

const styles = StyleSheet.create((theme) => ({
  card: {
    height: CARD_HEIGHT,
    padding: 0,
    gap: 0,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  copy: {
    paddingHorizontal: theme.spacing[5],
    paddingBottom: theme.spacing[4],
  },
}));
