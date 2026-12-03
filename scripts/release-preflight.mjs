import { existsSync, readFileSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { validate, LEGACY_ID } from '../config/release.cjs';

const flags = new Set(process.argv.slice(2));
const eas = process.env.EAS_BUILD === 'true';
if (!eas) for (const f of ['.env.local', '.env']) if (existsSync(f)) loadEnvFile(f);
const { expo } = JSON.parse(readFileSync('app.json', 'utf8'));
const store = flags.has('--store') || flags.has('--store-links') || (eas && process.env.EAS_BUILD_PROFILE === 'production');
const allowDemo = flags.has('--ci') && !eas;
const target = process.env.EAS_BUILD_PLATFORM || (flags.has('--ios') ? 'ios' : flags.has('--android') ? 'android' : 'all');
let services;
const filename = process.env.GOOGLE_SERVICES_JSON || 'google-services.json';
try {
  if (existsSync(filename) && (process.env.COUPLES_ENABLE_REMOTE_PUSH === '1' && target !== 'ios')) {
    services = JSON.parse(readFileSync(filename, 'utf8'));
  }
} catch {
  console.error('No se pudo leer google-services.json como JSON. Descarga el original desde Firebase.');
  process.exit(1);
}
const errors = validate({ env: process.env, expo, target, store, storeLinks: flags.has('--store-links'), allowDemo, services });
for (const error of errors) console.error('✗ ' + error);
if (errors.length) process.exit(1);
if (!store && (expo.android.package === LEGACY_ID || expo.ios.bundleIdentifier === LEGACY_ID)) {
  console.log('Aviso: identificador de prueba conservado para instalaciones existentes. Decide el ID definitivo antes de generar credenciales de tienda.');
}
console.log('✓ Configuración de COUPLES válida para ' + target + (store ? ' (candidato a tienda)' : '') + '.');
