import { Link } from 'expo-router';
import { sendPasswordResetEmail, signInWithEmailAndPassword } from 'firebase/auth';
import { useState } from 'react';
import { Btn, Err, H, Input, Muted, Screen, c, useAsync } from '../../components/ui';
import { auth } from '../../lib/firebase';

export default function Login() {
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [info, setInfo] = useState('');
  const { busy, err, run } = useAsync();
  return (
    <Screen center>
      <H>COUPLES 🤍</H>
      <Input placeholder="Correo" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
      <Input placeholder="Clave" secureTextEntry autoComplete="current-password" value={pw} onChangeText={setPw} />
      <Err>{err}</Err>
      {info ? <Muted>{info}</Muted> : null}
      <Btn label="Entrar" busy={busy} disabled={!email || !pw} onPress={() => run(() => signInWithEmailAndPassword(auth, email.trim(), pw))} />
      <Btn kind="ghost" label="Olvidé mi clave" disabled={!email} onPress={() => run(async () => { await sendPasswordResetEmail(auth, email.trim()); setInfo('Te enviamos un correo para restablecerla.'); })} />
      <Link href="/register" style={{ textAlign: 'center', color: c.muted, padding: 12 }}>Crear cuenta</Link>
    </Screen>
  );
}
