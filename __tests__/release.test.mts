import { deepEqual, match } from 'node:assert/strict';
import { test } from 'node:test';
import release from '../config/release.cjs';

const env = {
  EXPO_PUBLIC_FB_API_KEY: 'public-api-key',
  EXPO_PUBLIC_FB_AUTH_DOMAIN: 'couples-example.firebaseapp.com',
  EXPO_PUBLIC_FB_PROJECT_ID: 'couples-example',
  EXPO_PUBLIC_FB_SENDER_ID: '123456789',
  EXPO_PUBLIC_FB_APP_ID: '1:123456789:web:abcdef',
};
const expo = { android: { package: 'com.novawebstudio.couples' }, ios: { bundleIdentifier: 'com.novawebstudio.couples' } };
const services = {
  project_info: { project_id: 'couples-example', project_number: '123456789' },
  client: [{ client_info: { android_client_info: { package_name: 'com.novawebstudio.couples' } } }],
};
test('una compilación sin push no requiere archivos de FCM', () => {
  deepEqual(release.validate({ env, expo, target: 'all' }), []);
});
test('la app web y Android no se mezclan con otro Firebase', () => {
  const bad = { ...env, EXPO_PUBLIC_FB_APP_ID: '1:9999:web:x' };
  match(release.validate({ env: bad, expo, target: 'all' }).join(' '), /mismo proyecto/);
  const push = { ...env, COUPLES_ENABLE_REMOTE_PUSH: '1' };
  deepEqual(release.validate({ env: push, expo, target: 'ios' }), []);
  deepEqual(release.validate({ env: push, expo, target: 'android', services }), []);
  match(release.validate({ env: push, expo, target: 'android', services: { ...services, client: [] } }).join(' '), /android.package/);
});
test('rechaza fixtures en un build real y bloquea el ID de pruebas para tienda', () => {
  match(release.validate({ env: { ...env, EXPO_PUBLIC_FB_PROJECT_ID: 'demo-nido' }, expo, target: 'all' }).join(' '), /ficticias/);
  match(release.validate({ env, expo: { ...expo, android: { package: release.LEGACY_ID } }, target: 'all', store: true }).join(' '), /identificador de prueba/);
});
test('comprueba enlaces de fichas aparte de la compilación', () => {
  deepEqual(release.validate({ env, expo, target: 'ios', store: true, storeLinks: false }), []);
  const invalid = { ...env, COUPLES_PRIVACY_URL: 'http://example.com' };
  match(release.validate({ env: invalid, expo, target: 'all', storeLinks: true }).join(' '), /COUPLES_PRIVACY_URL/);
});
