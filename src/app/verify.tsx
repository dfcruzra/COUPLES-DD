import { sendEmailVerification } from 'firebase/auth';
import { Btn, Err, H, P, Screen, useAsync } from '../components/ui';
import { useAuth } from '../lib/auth';
import { logout } from '../lib/session';

export default function Verify() {
  const { user, refresh } = useAuth();
  const { busy, err, run } = useAsync();
  return (
    <Screen center>
      <H>Verifica tu correo</H>
      <P>Enviamos un enlace a {user?.email}. Ábrelo y vuelve aquí.</P>
      <Err>{err}</Err>
      <Btn label="Ya verifiqué" busy={busy} onPress={() => run(async () => { if (!(await refresh())) throw new Error('Aún no está verificado'); })} />
      <Btn kind="sage" label="Reenviar correo" onPress={() => run(() => sendEmailVerification(user!))} />
      <Btn kind="ghost" label="Salir" onPress={logout} />
    </Screen>
  );
}
