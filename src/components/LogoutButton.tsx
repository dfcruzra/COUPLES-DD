import { logout } from '../lib/session';
import { Btn, Err, useAsync } from './ui';

export function LogoutButton({ coupleId, label = 'Salir' }: { coupleId?: string | null; label?: string }) {
  const { busy, err, run } = useAsync();
  return <>
    <Btn kind="ghost" label={label} busy={busy} onPress={() => run(() => logout(coupleId))} />
    <Err>{err}</Err>
  </>;
}
