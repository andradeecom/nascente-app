import { ThemeProvider, DarkTheme, DefaultTheme } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { UnistylesRuntime } from 'react-native-unistyles';
import { useTranslate } from '@/i18n';
import { useThemeStore } from '@/stores/theme';

export default function TabsLayout() {
  const translate = useTranslate();

  const themeName = useThemeStore((s) => s.theme);
  const { colors } = UnistylesRuntime.getTheme(themeName);
  const isDark = themeName === 'dark';

  return (
    <ThemeProvider value={isDark ? DarkTheme : DefaultTheme}>
      <NativeTabs
        tintColor={colors.semantic.accent}
        iconColor={colors.semantic.textSecondary}
        labelStyle={{ color: colors.semantic.textSecondary }}
        backgroundColor={colors.semantic.bgPrimary}
        indicatorColor={colors.semantic.accentSubtle}
        disableTransparentOnScrollEdge
        minimizeBehavior="onScrollDown"
        unstable_nativeProps={{
          colorScheme: isDark ? 'dark' : 'light',
          nativeContainerStyle: { backgroundColor: colors.semantic.bgPrimary },
        }}
      >
        <NativeTabs.Trigger name="index">
          <NativeTabs.Trigger.Label>{translate('tabs.home')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} md="home" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="reader">
          <NativeTabs.Trigger.Label>{translate('tabs.reader')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'book', selected: 'book.fill' }} md="menu_book" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="plans">
          <NativeTabs.Trigger.Label>{translate('tabs.plans')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="calendar" md="calendar_month" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="study">
          <NativeTabs.Trigger.Label>{translate('tabs.study')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={{ default: 'bookmark', selected: 'bookmark.fill' }} md="bookmark" />
        </NativeTabs.Trigger>

        <NativeTabs.Trigger name="settings">
          <NativeTabs.Trigger.Label>{translate('tabs.settings')}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf="slider.horizontal.3" md="tune" />
        </NativeTabs.Trigger>
      </NativeTabs>
    </ThemeProvider>
  );
}
