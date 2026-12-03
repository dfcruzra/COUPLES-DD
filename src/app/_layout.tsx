import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { AuthProvider, useAuth } from '../lib/auth';
import { getAuthRoute } from '../lib/authRoute';
import { c } from '../components/ui';

export { ErrorBoundary } from 'expo-router';

function Nav() {
  const { user, verified, loading } = useAuth();
  const state = getAuthRoute(loading, !!user, verified);
  if (state === 'loading') return <View style={{ flex: 1, justifyContent: 'center', backgroundColor: c.bg }}><ActivityIndicator color={c.rose} /></View>;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={state === 'guest'}><Stack.Screen name="(auth)" /></Stack.Protected>
      <Stack.Protected guard={state === 'verify'}><Stack.Screen name="verify" /></Stack.Protected>
      <Stack.Protected guard={state === 'app'}><Stack.Screen name="(app)" /></Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  return <AuthProvider><StatusBar style="dark" /><Nav /></AuthProvider>;
}
