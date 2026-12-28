import { Tabs } from 'expo-router';
import { useTranslate } from '@/i18n';
import { TabBar } from '@/navigator/TabBar';

export default function TabsLayout() {
  const translate = useTranslate();
  return (
    <Tabs backBehavior="history" screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      <Tabs.Screen name="index" options={{ title: translate('tabs.home') }} />
      <Tabs.Screen name="reader" options={{ title: translate('tabs.reader') }} />
      <Tabs.Screen name="plans" options={{ title: translate('tabs.plans') }} />
      <Tabs.Screen name="study" options={{ title: translate('tabs.study') }} />
      <Tabs.Screen name="settings" options={{ title: translate('tabs.settings') }} />
    </Tabs>
  );
}
