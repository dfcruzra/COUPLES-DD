import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { ActivityIndicator } from 'react-native';
import { Btn, Muted, Screen, c } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { CoupleProvider, PersonalProvider, usePair, useWorkspace } from '../../lib/couple';
import { WorkspaceMode } from '../../lib/workspaceMode';
import { usePush } from '../../lib/notify';
import { useReminders } from '../../lib/useReminders';
import { clearWidget, useWidgetSync } from '../../lib/widgetSync';
import { LogoutButton } from '../../components/LogoutButton';

export default function AppLayout() {
  const { profile, user, profileError, retryProfile } = useAuth();
  if (!user) return null;
  if (!profile) return (
    <Screen center>
      {profileError ? <><Muted>{profileError}</Muted><Btn label="Reintentar" onPress={retryProfile} /></>
        : <><ActivityIndicator color={c.rose} /><Muted>Cargando tu perfil…</Muted></>}
      <LogoutButton label="Cerrar sesión" />
    </Screen>
  );
  const shell = <Shell key={user.uid} />;
  return profile.coupleId
    ? <CoupleProvider key={user.uid + ':' + profile.coupleId} id={profile.coupleId}>{shell}</CoupleProvider>
    : shell;
}

const titles = {
  schedule: 'Horarios', tasks: 'Tareas', diary: 'Diario', memories: 'Álbum de recuerdos', capsule: 'Cápsula del tiempo',
  plans: 'Buzón de planes', milestones: 'Hitos', settings: 'Ajustes', pair: 'Vinculación', about: 'Acerca de COUPLES',
};

function Shell() {
  const { user, profile } = useAuth();
  const pair = usePair();
  const [privateMode, setPrivateMode] = useState(false);
  const canUsePair = !!pair && pair.ready && !pair.failed && pair.members.length === 2 && !pair.closed && !pair.gone;
  const personal = !canUsePair || privateMode;
  const children = <WorkspaceMode.Provider value={{ canUsePair, setPrivateMode }}>
    <WorkspaceScreens key={personal ? 'personal' : pair.id} />
  </WorkspaceMode.Provider>;
  return personal && user && profile
    ? <PersonalProvider uid={user.uid} profile={profile}>{children}</PersonalProvider>
    : children;
}

function CoupleServices() {
  useWidgetSync();
  useEffect(() => () => { void clearWidget(); }, []);
  return null;
}

function WorkspaceScreens() {
  const { personal, id, uid } = useWorkspace();
  usePush(personal ? null : id, uid);
  useReminders();
  return <>
    {!personal && <CoupleServices />}
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.text, headerShadowVisible: false, contentStyle: { backgroundColor: c.bg } }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      {Object.entries(titles).map(([name, title]) => <Stack.Screen key={name} name={name} options={{ title }} />)}
      <Stack.Protected guard={!personal}><Stack.Screen name="games" options={{ title: 'Juegos' }} /></Stack.Protected>
    </Stack>
  </>;
}
