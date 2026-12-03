import { router, useLocalSearchParams } from 'expo-router';
import { ClosedScreen, LinkScreen, WaitingScreen } from '../../components/Link';
import { Btn, H, Muted, Screen } from '../../components/ui';
import { useUnlinking } from '../../lib/flags';
import { usePair } from '../../lib/couple';

export default function PairScreen() {
  const pair = usePair();
  const unlinking = useUnlinking();
  const { action } = useLocalSearchParams();
  if (!pair) return <LinkScreen action={action === 'create' || action === 'join' ? action : undefined} />;
  if (unlinking) return <Screen center><Muted>Cerrando el espacio compartido…</Muted><Btn kind="ghost" label="Volver a mi espacio" onPress={() => router.navigate('/')} /></Screen>;
  if (!pair.ready || pair.failed) return <Screen center>
    <Muted>{pair.failed ? 'No pudimos consultar el vínculo. Revisa tu conexión.' : 'Cargando la invitación…'}</Muted>
    <Btn label="Reintentar" onPress={pair.retry} />
    <Btn kind="ghost" label="Volver al inicio" onPress={() => router.navigate('/')} />
  </Screen>;
  if (pair.gone || pair.closed) return <ClosedScreen gone={pair.gone} />;
  if (pair.members.length < 2) return <WaitingScreen />;
  return <Screen center><H>Tu pareja está vinculada</H><Btn label="Volver al inicio" onPress={() => router.navigate('/')} /></Screen>;
}
