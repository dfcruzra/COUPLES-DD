import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { collection, deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Linking } from 'react-native';
import { Btn, Card, Chip, Err, H2, Input, Muted, P, Row, Screen, Toggle, useAsync } from '../../components/ui';
import { useAuth } from '../../lib/auth';
import { useWorkspace } from '../../lib/couple';
import { useQuery } from '../../lib/db';
import { db } from '../../lib/firebase';
import { useUnlinkError } from '../../lib/flags';
import { registerPush, remotePushEnabled, requestLocalNotifications } from '../../lib/notify';
import { deleteAccount, unlinkCouple } from '../../lib/pairing';
import { PREF_LABELS, Prefs, setPref, usePrefs } from '../../lib/prefs';
import { PublicPolicyLinks } from '../../components/PublicPolicyLinks';
import { LogoutButton } from '../../components/LogoutButton';
import { todayKey } from '../../lib/time';
import { UNIFORMS, offsetFor, uniformIndex } from '../../lib/uniform';

export default function Settings() {
  const { user, profile } = useAuth();
  const { personal, uid, id, me, ref, offset } = useWorkspace();
  const { prefs } = usePrefs();
  const blockedQuery = useMemo(() => collection(db, 'users', uid, 'blocked'), [uid]);
  const { data: blocked } = useQuery<{ createdAt?: { toDate(): Date } }>(blockedQuery);
  const [name, setName] = useState(me?.displayName ?? '');
  const [info, setInfo] = useState('');
  const [perm, setPerm] = useState('');
  const [pw, setPw] = useState('');
  const [asking, setAsking] = useState(false);
  const { err, run } = useAsync();
  const unlinkErr = useUnlinkError();
  const today = todayKey();
  const cur = uniformIndex(today, offset);
  useEffect(() => { Notifications.getPermissionsAsync().then((p) => setPerm(p.status)).catch(() => setPerm('')); }, [info]);

  const confirmUnlink = () => Alert.alert('Desvincular pareja',
    'Se borrarán los datos compartidos (mensajes, diario, recuerdos, cápsulas, bosque, horarios…). Tu pareja verá el aviso y podrá borrar su parte. Tu cuenta se conserva. No se puede deshacer.',
    [{ text: 'Cancelar', style: 'cancel' }, { text: 'Desvincular y borrar', style: 'destructive', onPress: () => run(() => unlinkCouple(id, uid)) }]);
  const confirmDelete = () => Alert.alert('Eliminar cuenta',
    'Se borrará tu cuenta, tu perfil, los datos personales y los datos compartidos de la pareja que están a tu alcance. No se puede deshacer.',
    [{ text: 'Cancelar', style: 'cancel' }, { text: 'Eliminar todo', style: 'destructive', onPress: () => run(() => deleteAccount(user!, pw)) }]);

  return (
    <Screen scroll noTop>
      <Card>
        <H2>Tu nombre</H2>
        <Input autoCapitalize="words" maxLength={40} value={name} onChangeText={setName} />
        <Btn label="Guardar nombre" disabled={!name.trim() || name.trim() === me?.displayName} onPress={() => run(() => updateDoc(doc(db, 'users', uid), { displayName: name.trim() }))} />
      </Card>
      <Card>
        <H2>Calibrar uniforme</H2>
        <Muted>El ciclo Rojo → Verde → Amarillo no se detiene en descansos ni festivos. Indica qué color es HOY para ajustarlo.</Muted>
        <Row style={{ flexWrap: 'wrap' }}>
          {UNIFORMS.map((u, i) => (
            <Chip key={u.name} label={`${u.emoji} ${u.name}`} active={cur === i} color={u.hex}
              onPress={() => run(() => setDoc(ref('settings', 'uniform'), { offset: offsetFor(today, i) }, { merge: true }))} />
          ))}
        </Row>
      </Card>
      <Card>
        <H2>Notificaciones</H2>
        <Muted>Permiso: {perm === 'granted' ? 'concedido ✓' : perm === 'denied' ? 'denegado' : 'sin decidir'}</Muted>
        <Btn kind="mist" label={perm === 'denied' ? 'Abrir ajustes del teléfono' : 'Activar / reintentar permisos'} busy={asking} onPress={async () => {
          if (perm === 'denied') { Linking.openSettings(); return; }
          setAsking(true);
          try {
            const r = personal ? await requestLocalNotifications() ? 'locals-only' : 'denied' : await registerPush(id, uid, true);
            setInfo(r === 'ok' ? 'Recordatorios y avisos de pareja activados ✓'
              : r === 'locals-only' ? 'Recordatorios en este teléfono activados ✓'
              : r === 'denied' ? 'Permiso denegado: actívalo en los ajustes del teléfono.'
              : r === 'no-project' ? 'Recordatorios activos. Faltan los datos de Expo para los avisos de pareja.'
              : r === 'unsupported' ? 'Recordatorios activos. Los avisos de pareja requieren un teléfono físico.'
              : 'No se pudo registrar el dispositivo. Reintenta.');
          } catch {
            setInfo('No se pudo consultar el permiso de notificaciones.');
          } finally { setAsking(false); }
        }} />
        {info ? <P>{info}</P> : null}
        {(Object.keys(PREF_LABELS) as (keyof Prefs)[]).map((k) => <Toggle key={k} label={PREF_LABELS[k]} value={prefs[k]} onChange={(v) => setPref(k, v)} />)}
        <Muted>Los recordatorios se programan en este teléfono para los próximos 7 días y se actualizan al abrir la app.{!personal && remotePushEnabled() && ' Para los avisos compartidos, ambas personas necesitan la app con avisos activos.'}</Muted>
      </Card>
      <Card>
        <H2>Privacidad y cuenta</H2>
        <Muted>{personal ? 'Los datos personales solo son accesibles desde tu cuenta.' : 'Las notas y los recuerdos compartidos se guardan aparte de tu espacio personal.'}</Muted>
        {personal ? <Btn kind="ghost" label="Vinculación" onPress={() => router.navigate('/pair')} /> : <Btn kind="ghost" label="Desvincular pareja" onPress={confirmUnlink} /> }
        {blocked.map((entry) => (
          <Btn key={entry.id} kind="ghost" label={entry.createdAt ? 'Quitar bloqueo del ' + entry.createdAt.toDate().toLocaleDateString('es-CO') : 'Quitar bloqueo'}
            onPress={() => Alert.alert('¿Quitar bloqueo?', 'No se recuperará el vínculo anterior. Para un vínculo nuevo necesitarán otra invitación.', [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Quitar bloqueo', onPress: () => run(() => deleteDoc(doc(db, 'users', uid, 'blocked', entry.id))) },
            ])} />
        ))}
        <PublicPolicyLinks />
        <LogoutButton label="Cerrar sesión" coupleId={profile?.coupleId} />
      </Card>
      <Card tint="#FBF1F2">
        <H2>Eliminar mi cuenta</H2>
        <Muted>Por seguridad, escribe tu clave para confirmar.</Muted>
        <Input placeholder="Tu clave" secureTextEntry autoComplete="current-password" value={pw} onChangeText={setPw} />
        <Btn kind="ghost" label="Eliminar mi cuenta y datos" disabled={!pw} onPress={confirmDelete} />
      </Card>
      <Err>{err || unlinkErr}</Err>
    </Screen>
  );
}
