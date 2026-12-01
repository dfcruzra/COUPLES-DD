import { Redirect } from 'expo-router';
import { useAuth } from '../lib/auth';

export default function Index() {
  const { user, verified, loading } = useAuth();

  if (loading) return null;

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!verified) {
    return <Redirect href="/verify" />;
  }

  return <Redirect href="/(app)" />;
}
