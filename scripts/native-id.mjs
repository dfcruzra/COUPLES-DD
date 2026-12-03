import { readFileSync, writeFileSync } from 'node:fs';
import { nativeId, LEGACY_ID } from '../config/release.cjs';

const [value] = process.argv.slice(2);
if (!nativeId(value) || value === LEGACY_ID) {
  console.error('Uso (solo si aún no tienes identificadores registrados): npm run native:id -- com.novawebstudio.couples');
  process.exit(1);
}
const file = 'app.json';
const config = JSON.parse(readFileSync(file, 'utf8'));
const { expo } = config;
if (expo.android.package === value && expo.ios.bundleIdentifier === value) {
  console.log('Los dos identificadores ya están configurados.'); process.exit(0);
}
if (expo.extra?.eas?.projectId || expo.android.package !== LEGACY_ID || expo.ios.bundleIdentifier !== LEGACY_ID) {
  console.error('No se cambian identificadores existentes automáticamente. Verifica Expo, Apple y Google antes de editar app.json.');
  process.exit(1);
}
expo.android.package = value;
expo.ios.bundleIdentifier = value;
writeFileSync(file, JSON.stringify(config, null, 2) + '\n');
console.log('Identificadores actualizados en app.json. Si ya generaste android/ios, vuelve a generarlos antes de compilar.');
