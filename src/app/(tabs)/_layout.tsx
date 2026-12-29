import { useState } from 'react';
import { Tabs, usePathname } from 'expo-router';
import { useTranslate } from '@/i18n';
import { TabBar } from '@/navigator/TabBar';
import { SetTabBarAccessibilityHidden } from '@/navigator/tab-bar-accessibility';

export default function TabsLayout() {
  const translate = useTranslate();
  const pathname = usePathname();
  const hideTabBar = pathname === '/plans/create';
  const [accessibilityHidden, setAccessibilityHidden] = useState(false);
  return (
    <SetTabBarAccessibilityHidden.Provider value={setAccessibilityHidden}>
      <Tabs
        backBehavior="history"
        screenOptions={{ headerShown: false }}
        tabBar={(props) => (hideTabBar ? null : <TabBar {...props} accessibilityHidden={accessibilityHidden} />)}
      >
        <Tabs.Screen name="index" options={{ title: translate('tabs.home') }} />
        <Tabs.Screen name="reader" options={{ title: translate('tabs.reader') }} />
        <Tabs.Screen name="plans" options={{ title: translate('tabs.plans') }} />
        <Tabs.Screen name="study" options={{ title: translate('tabs.study') }} />
        <Tabs.Screen name="settings" options={{ title: translate('tabs.settings') }} />
      </Tabs>
    </SetTabBarAccessibilityHidden.Provider>
  );
}
