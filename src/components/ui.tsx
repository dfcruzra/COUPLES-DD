import { ReactNode, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, TextInputProps, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { c } from '../lib/theme';
export { c };

export const Screen = ({ children, center, scroll, noTop }: { children: ReactNode; center?: boolean; scroll?: boolean; noTop?: boolean }) => (
  <SafeAreaView edges={noTop ? ['bottom', 'left', 'right'] : undefined} style={{ flex: 1, backgroundColor: c.bg }}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      {scroll ? (
        <ScrollView contentContainerStyle={{ padding: 20, gap: 14, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">{children}</ScrollView>
      ) : (
        <View style={{ flex: 1, padding: 20, gap: 14, justifyContent: center ? 'center' : 'flex-start' }}>{children}</View>
      )}
    </KeyboardAvoidingView>
  </SafeAreaView>
);

export const Card = ({ children, tint }: { children: ReactNode; tint?: string }) => (
  <View style={{ backgroundColor: tint ?? c.card, borderColor: c.line, borderWidth: 1, borderRadius: 16, padding: 16, gap: 10 }}>{children}</View>
);
export const Row = ({ children, gap = 8, style }: { children: ReactNode; gap?: number; style?: ViewStyle }) => (
  <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>
);
export const H = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={{ fontSize: 26, fontWeight: '700', color: c.text }}>{children}</Text>;
export const H2 = ({ children }: { children: ReactNode }) => <Text accessibilityRole="header" style={{ fontSize: 18, fontWeight: '700', color: c.text }}>{children}</Text>;
export const P = ({ children }: { children: ReactNode }) => <Text style={{ fontSize: 16, color: c.text }}>{children}</Text>;
export const Muted = ({ children }: { children: ReactNode }) => <Text style={{ fontSize: 14, color: c.muted }}>{children}</Text>;
export const Err = ({ children }: { children?: string }) => (children ? <Text accessibilityRole="alert" style={{ color: c.error, fontSize: 14 }}>{children}</Text> : null);
export const Loading = () => <ActivityIndicator accessibilityLabel="Cargando" color={c.rose} style={{ padding: 16 }} />;
export const Empty = ({ children }: { children: ReactNode }) => <Text style={{ color: c.muted, textAlign: 'center', padding: 16 }}>{children}</Text>;

export const Btn = ({ label, onPress, kind = 'rose', busy, disabled }: {
  label: string; onPress: () => void; kind?: 'rose' | 'sage' | 'mist' | 'peach' | 'ghost'; busy?: boolean; disabled?: boolean;
}) => (
  <Pressable
    accessibilityRole="button" accessibilityState={{ disabled: !!(busy || disabled), busy: !!busy }}
    disabled={busy || disabled} onPress={onPress}
    style={{ minHeight: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14,
      backgroundColor: kind === 'ghost' ? 'transparent' : c[kind], opacity: disabled ? 0.5 : 1 }}>
    {busy ? <ActivityIndicator color={c.text} /> : <Text style={{ color: c.text, fontSize: 16, fontWeight: '600' }}>{label}</Text>}
  </Pressable>
);

export const Chip = ({ label, active, onPress, color = c.rose }: { label: string; active?: boolean; onPress: () => void; color?: string }) => (
  <Pressable accessibilityRole="button" accessibilityState={{ selected: !!active }} onPress={onPress}
    style={{ minHeight: 44, paddingHorizontal: 14, borderRadius: 22, justifyContent: 'center', borderWidth: 1, borderColor: active ? color : c.line, backgroundColor: active ? color : c.card }}>
    <Text style={{ color: c.text, fontWeight: active ? '700' : '500' }}>{label}</Text>
  </Pressable>
);

export const Input = (p: TextInputProps) => (
  <TextInput
    placeholderTextColor={c.muted} autoCapitalize="none" accessibilityLabel={p.accessibilityLabel ?? p.placeholder} {...p}
    style={[{ minHeight: 52, borderWidth: 1, borderColor: c.line, borderRadius: 14, paddingHorizontal: 14, paddingVertical: p.multiline ? 12 : 0,
      fontSize: 16, color: c.text, backgroundColor: c.card, textAlignVertical: p.multiline ? 'top' : 'center' }, p.style]}
  />
);

export const Toggle = ({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) => (
  <Row style={{ justifyContent: 'space-between', minHeight: 48 }}>
    <Text style={{ flex: 1, fontSize: 16, color: c.text }}>{label}</Text>
    <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: c.sage, false: c.line }} thumbColor={value ? c.text : '#FFFFFF'} />
  </Row>
);

const M: Record<string, string> = {
  'auth/invalid-credential': 'Correo o clave incorrectos',
  'auth/email-already-in-use': 'Ese correo ya está registrado',
  'auth/weak-password': 'La clave es muy débil',
  'auth/invalid-email': 'Correo inválido',
  'auth/network-request-failed': 'Sin conexión',
  'auth/too-many-requests': 'Demasiados intentos, espera un momento',
  'auth/requires-recent-login': 'Vuelve a iniciar sesión antes de cambiar tu cuenta.',
  'permission-denied': 'No hay permiso para hacer este cambio. Comprueba tu cuenta y vuelve a intentarlo.',
  'unavailable': 'No hay conexión con el servicio. Vuelve a intentarlo.',
  'not-found': 'Ese dato ya no está disponible.',
};

export function useAsync() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const running = useRef(false);
  const run = async (f: () => Promise<unknown>) => {
    if (running.current) return;
    running.current = true;
    setBusy(true); setErr('');
    try { await f(); }
    catch (error) {
      const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
      const fallback = error instanceof Error && !code ? error.message : 'No se pudo completar la acción.';
      if (code && !M[code]) console.warn(code);
      setErr(M[code] ?? fallback);
    } finally { running.current = false; setBusy(false); }
  };
  return { busy, err, run };
}
