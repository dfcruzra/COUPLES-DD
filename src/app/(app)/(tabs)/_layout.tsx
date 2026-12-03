import { Tabs } from 'expo-router';
import { Text } from 'react-native';
import { useWorkspace } from '../../../lib/couple';
import { c } from '../../../components/ui';

const icon = (e: string) => {
  const TabIcon = ({ focused }: { focused: boolean }) => <Text style={{ fontSize: 22, opacity: focused ? 1 : 0.5 }}>{e}</Text>;
  TabIcon.displayName = `TabIcon(${e})`;
  return TabIcon;
};

export default function TabsLayout() {
  const { personal } = useWorkspace();
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: c.text, tabBarInactiveTintColor: c.muted, tabBarStyle: { backgroundColor: c.card, borderTopColor: c.line } }}>
      <Tabs.Screen name="index" options={{ title: 'Inicio', tabBarAccessibilityLabel: 'Pestaña Inicio', tabBarIcon: icon('🏡') }} />
      <Tabs.Screen name="calendar" options={{ title: 'Calendario', tabBarAccessibilityLabel: 'Pestaña Calendario', tabBarIcon: icon('📅') }} />
      <Tabs.Protected guard={!personal}>
      <Tabs.Screen name="chat" options={{ title: 'Chat', tabBarAccessibilityLabel: 'Pestaña Chat', tabBarIcon: icon('💬') }} />
      <Tabs.Screen name="forest" options={{ title: 'Bosque', tabBarAccessibilityLabel: 'Pestaña Bosque', tabBarIcon: icon('🌳') }} />
      </Tabs.Protected>
      <Tabs.Screen name="more" options={{ title: 'Más', tabBarAccessibilityLabel: 'Pestaña Más', tabBarIcon: icon('✨') }} />
    </Tabs>
  );
}
