import { Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { ClosedScreen, LinkScreen, WaitingScreen } from '../../components/Link';
import { Screen, c } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { CoupleProvider, useCouple } from '../../lib/couple';
import { useUnlinking } from '../../lib/flags';
import { usePush } from '../../lib/notify';
import { useReminders } from '../../lib/useReminders';
import { useWidgetSync } from '../../lib/widgetSync';

export default function AppLayout() {
  const { profile } = useAuth();
  if (!profile) return <Screen center><ActivityIndicator color={c.rose} /></Screen>;
  if (!profile.coupleId) return <LinkScreen />;
  return <CoupleProvider id={profile.coupleId}><Gate /></CoupleProvider>;
}

const titles: Record<string, string> = {
  schedule: 'Horarios', tasks: 'Tareas', diary: 'Diario', memories: 'Álbum de recuerdos', capsule: 'Cápsula del tiempo',
  plans: 'Buzón de planes', milestones: 'Hitos', games: 'Juegos', settings: 'Ajustes',
};

function Gate() {
  const { ready, members, uid, id, closed, closedBy, gone } = useCouple();
  const unlinking = useUnlinking();
  usePush(id, uid);
  useReminders();
  useWidgetSync();
  if (!ready || unlinking) return <Screen center><ActivityIndicator color={c.rose} /></Screen>;
  if (gone || (closed && closedBy !== uid)) return <ClosedScreen gone={gone} />;
  if (members.length < 2) return <WaitingScreen />;
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, headerShadowVisible: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {Object.entries(titles).map(([name, title]) => <Stack.Screen key={name} name={name} options={{ title }} />)}
    </Stack>
  );
}
