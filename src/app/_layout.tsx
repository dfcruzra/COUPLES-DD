import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AuthProvider, useAuth } from '../lib/auth';

export { ErrorBoundary } from 'expo-router';

function Nav() {
  const { user, verified, loading } = useAuth();
  if (loading) return null;
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={!user}><Stack.Screen name="(auth)" /></Stack.Protected>
      <Stack.Protected guard={!!user && !verified}><Stack.Screen name="verify" /></Stack.Protected>
      <Stack.Protected guard={!!user && verified}><Stack.Screen name="(app)" /></Stack.Protected>
    </Stack>
  );
}

export default function Root() {
  return <AuthProvider><StatusBar style="dark" /><Nav /></AuthProvider>;
}
