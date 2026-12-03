import { Link } from 'expo-router';
import { createUserWithEmailAndPassword, sendEmailVerification, updateProfile } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { useState } from 'react';
import { Btn, Err, H, Input, Screen, Toggle, c, useAsync } from '../../components/ui';
import { auth, db } from '../../lib/firebase';
import { PublicPolicyLinks } from '../../components/PublicPolicyLinks';
import { flags } from '../../lib/flags';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [ok, setOk] = useState(false);
  const { busy, err, run } = useAsync();
  // `registering` evita que AuthProvider cree el perfil "de rescate" a la vez que este formulario (carrera que dejaba el nombre mal).
  const submit = () => run(async () => {
    flags.registering = true;
    try {
      const { user } = await createUserWithEmailAndPassword(auth, email.trim(), pw);
      await updateProfile(user, { displayName: name.trim() }).catch(console.warn);
      await sendEmailVerification(user).catch(console.warn);
      await setDoc(doc(db, 'users', user.uid), {
        displayName: name.trim(), coupleId: null, calmMode: false, createdAt: serverTimestamp(), consentAt: serverTimestamp(),
      });
    } finally { flags.registering = false; }
  });
  return (
    <Screen center scroll>
      <H>Crear cuenta</H>
      <Input placeholder="Tu nombre" maxLength={40} autoCapitalize="words" autoComplete="name" value={name} onChangeText={setName} />
      <Input placeholder="Correo" keyboardType="email-address" autoComplete="email" value={email} onChangeText={setEmail} />
      <Input placeholder="Clave (mín. 8)" secureTextEntry autoComplete="new-password" value={pw} onChangeText={setPw} />
      <Toggle label="Entiendo que mis datos se guardan en Firebase. Mi espacio personal es privado y puedo borrar mi cuenta cuando quiera." value={ok} onChange={setOk} />
      <PublicPolicyLinks />
      <Err>{err}</Err>
      <Btn label="Registrarme" busy={busy} disabled={!name.trim() || !email || pw.length < 8 || !ok} onPress={submit} />
      <Link href="/login" style={{ textAlign: 'center', color: c.muted, padding: 12 }}>Ya tengo cuenta</Link>
    </Screen>
  );
}
