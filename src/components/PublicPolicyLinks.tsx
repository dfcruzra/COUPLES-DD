import Constants from 'expo-constants';
import { Linking } from 'react-native';
import { Btn } from './ui';

const labels = {
  privacy: 'Política de privacidad',
  deletion: 'Solicitar eliminación de cuenta',
  support: 'Ayuda y reportes',
} as const;

export function PublicPolicyLinks() {
  const links = Constants.expoConfig?.extra?.publicLinks as Partial<Record<keyof typeof labels, string>> | undefined;
  return <>{Object.entries(labels).map(([key, label]) => {
    const url = links?.[key as keyof typeof labels];
    return url ? <Btn key={key} kind="ghost" label={label} onPress={() => { void Linking.openURL(url).catch(console.warn); }} /> : null;
  })}</>;
}
