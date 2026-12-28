import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { StyleSheet, UnistylesRuntime } from 'react-native-unistyles';
import { Text } from '@/components/atoms';
import { useThemeStore } from '@/stores/theme';
import { tabIcons } from '@/navigator/tab-icons';

export function TabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
  accessibilityHidden,
}: BottomTabBarProps & { accessibilityHidden: boolean }) {
  const name = useThemeStore((s) => s.theme);
  const { colors, spacing } = UnistylesRuntime.getTheme(name);

  return (
    <View
      accessibilityElementsHidden={accessibilityHidden}
      importantForAccessibility={accessibilityHidden ? 'no-hide-descendants' : 'auto'}
      style={[styles.bar, { paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right }]}
    >
      {state.routes.map((route, index) => {
        const selected = index === state.index;
        const label = descriptors[route.key].options.title;
        const color = selected ? colors.semantic.accent : colors.semantic.textSecondary;
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityLabel={label}
            accessibilityState={{ selected }}
            style={[styles.tab, selected && styles.active]}
            onPress={() => {
              const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
              if (!selected && !event.defaultPrevented) navigateToTab(route.key);
            }}
            onLongPress={() => emitter.emit({ type: 'tabLongPress', target: route.key })}
          >
            <Svg width={spacing[5]} height={spacing[5]} viewBox="0 0 341.333 341.333" accessible={false}>
              <Path d={tabIcons[route.name]} fill={color} />
            </Svg>
            <Text style={[styles.label, selected && styles.selected]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  bar: {
    flexDirection: 'row',
    backgroundColor: theme.colors.semantic.bgPrimary,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: theme.colors.semantic.bgTertiary,
  },
  tab: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: theme.spacing[2],
    gap: theme.spacing[1],
    borderTopWidth: theme.spacing[0.5],
    borderTopColor: 'transparent',
  },
  active: { borderTopColor: theme.colors.semantic.accent },
  label: {
    textAlign: 'center',
    color: theme.colors.semantic.textSecondary,
    fontSize: theme.font.sizes.metadata,
    lineHeight: theme.font.lineHeights.metadata,
  },
  selected: { color: theme.colors.semantic.accent, fontWeight: theme.font.weights.semibold },
}));
