import { router, useLocalSearchParams } from 'expo-router';
import { ClosedScreen, LinkScreen, WaitingScreen } from '../../components/Link';
import { Btn, H, Muted, Screen } from '../../components/ui';
import { usePair } from '../../lib/couple';

export default function PairScreen() {
  const pair = usePair();
  const { action } = useLocalSearchParams();
  if (!pair) return <LinkScreen action={action === 'create' || action === 'join' ? action : undefined} />;
  if (!pair.ready) return <Screen center><Muted>Cargando la invitación…</Muted></Screen>;
  if (pair.gone || pair.closed) return <ClosedScreen gone={pair.gone} />;
  if (pair.members.length < 2) return <WaitingScreen />;
  return <Screen center><H>Tu pareja está vinculada</H><Btn label="Volver al inicio" onPress={() => router.navigate('/')} /></Screen>;
}
