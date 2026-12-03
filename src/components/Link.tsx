import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Share, Text } from 'react-native';
import { useAuth } from '../lib/auth';
import { usePair } from '../lib/couple';
import { useUnlinkError } from '../lib/flags';
import { CODE_LEN } from '../lib/invite';
import { abandonLink, createCouple, joinCouple, unlinkCouple } from '../lib/pairing';
import { LogoutButton } from './LogoutButton';
import { Btn, Card, Err, H, Input, Muted, P, Screen, c, useAsync } from './ui';

export function LinkScreen({ action }: { action?: 'create' | 'join' }) {
  const { user } = useAuth();
  const [code, setCode] = useState('');
  const { busy, err, run } = useAsync();
  return (
    <Screen center scroll noTop>
      <H>Vincula tu pareja 🤍</H>
      {action !== 'join' && <Card>
        <P>Crea tu espacio y comparte el código con tu pareja.</P>
        <Btn label="Crear pareja" busy={busy} onPress={() => run(() => createCouple(user!.uid))} />
      </Card>}
      {action !== 'create' && <Card>
        <Input placeholder="Código de invitación" autoCapitalize="characters" maxLength={CODE_LEN} value={code} onChangeText={(t) => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
        <Btn kind="sage" label="Unirme" busy={busy} disabled={code.trim().length < CODE_LEN} onPress={() => run(() => joinCouple(user!.uid, code))} />
      </Card>}
      <Err>{err}</Err>
      <Btn kind="mist" label="Volver a mi espacio" onPress={() => router.navigate('/')} />
      <LogoutButton />
    </Screen>
  );
}

export function WaitingScreen() {
  const { inviteCode, id, uid } = usePair()!;
  const { busy, err, run } = useAsync();
  const unlinkErr = useUnlinkError();
  return (
    <Screen center scroll noTop>
      <H>Esperando a tu pareja ⏳</H>
      <Card>
        <P>Comparte este código. Cuando lo ingrese, ambos entran automáticamente.</P>
        <Text selectable style={{ fontSize: 26, fontWeight: '700', letterSpacing: 3, color: c.text }}>{inviteCode}</Text>
        <Btn label="Compartir código" onPress={() => Share.share({ message: `Únete a mi pareja en COUPLES con este código: ${inviteCode}` })} />
      </Card>
      <Err>{err || unlinkErr}</Err>
      <Btn kind="ghost" label="Cancelar invitación" busy={busy} onPress={() => Alert.alert('Cancelar invitación', 'El código dejará de funcionar y se borrará este espacio vacío.', [
        { text: 'Volver', style: 'cancel' }, { text: 'Cancelar invitación', style: 'destructive', onPress: () => run(() => unlinkCouple(id, uid)) }])} />
      <Btn kind="mist" label="Volver a mi espacio" onPress={() => router.navigate('/')} />
      <LogoutButton coupleId={id} />
    </Screen>
  );
}

/** La pareja fue cerrada por la otra persona (o ya no existe). El borrado solo ocurre cuando el usuario lo confirma. */
export function ClosedScreen({ gone }: { gone: boolean }) {
  const { id, uid } = usePair()!;
  const { busy, err, run } = useAsync();
  const unlinkErr = useUnlinkError();
  return (
    <Screen center scroll noTop>
      <H>{gone ? 'Esta pareja ya no existe' : 'Tu pareja desvinculó el espacio'}</H>
      <Card>
        <P>{gone ? 'El espacio compartido fue eliminado.' : 'Para seguir, borra los datos compartidos que están a tu alcance y vuelve a empezar.'}</P>
        <Muted>Tu cuenta no se elimina; podrás crear o unirte a otra pareja.</Muted>
        <Err>{err || unlinkErr}</Err>
        <Btn label={gone ? 'Continuar' : 'Borrar datos compartidos y continuar'} busy={busy}
          onPress={() => run(() => (gone ? abandonLink(id, uid) : unlinkCouple(id, uid)))} />
      </Card>
      <Btn kind="mist" label="Volver a mi espacio" onPress={() => router.navigate('/')} />
      <LogoutButton coupleId={id} />
    </Screen>
  );
}
