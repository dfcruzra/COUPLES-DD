// Ejecuta las pruebas de reglas en el emulador de Firestore con diagnóstico previo y de fallo.
// Uso: npm run test:rules        (no toca tu proyecto real: usa el proyecto ficticio "demo-nido")
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';

const run = (cmd, args) => spawnSync(cmd, args, { encoding: 'utf8', shell: process.platform === 'win32' });
const fail = (msg) => { console.error(`\n❌ ${msg}`); process.exit(1); };

// 1) Java: firebase-tools 15 requiere Java 21+ para el emulador de Firestore.
const j = run('java', ['-version']);
const out = `${j.stderr ?? ''}${j.stdout ?? ''}`;
const major = Number(/version "(\d+)(?:\.(\d+))?/.exec(out)?.[1] === '1' ? /version "1\.(\d+)/.exec(out)?.[1] : /version "(\d+)/.exec(out)?.[1]);
if (!out || j.error) fail('Java no está instalado o no está en el PATH. Instala Java 21+ (por ejemplo Temurin: https://adoptium.net) y abre una terminal nueva.');
if (!(major >= 21)) fail(`Java ${major || '?'} es muy antiguo: el emulador de Firestore necesita Java 21 o superior.\n${out.split('\n')[0]}`);
console.log(`✅ Java ${major}`);

// 2) Puertos: 8080 (Firestore) y 4400/4500/9150 (hub, logging y coordinación interna del emulador).
const inUse = (port) => new Promise((res) => {
  const s = net.createServer().once('error', () => res(true)).once('listening', () => s.close(() => res(false)));
  s.listen(port, '127.0.0.1');
});
for (const p of [8080, 9099, 4400, 4500, 9150]) if (await inUse(p)) fail(`El puerto ${p} está ocupado (¿otro emulador abierto?). Ciérralo o cambia el puerto en firebase.json.`);
console.log('✅ Puertos libres');

// 3) firebase-tools
const fb = run('firebase', ['--version']);
if (fb.status !== 0) fail('Falta firebase-tools. Instálalo con: npm install -g firebase-tools');
console.log(`✅ firebase-tools ${fb.stdout.trim()}`);

// 4) Sintaxis de las reglas, antes de arrancar el emulador.
const lint = run('npx', ['eslint', '-c', 'eslint.rules.config.mjs', '--no-warn-ignored', 'firestore.rules']);
if (lint.status !== 0) fail(`firestore.rules tiene errores de sintaxis:\n${lint.stdout}${lint.stderr}`);
console.log('✅ Sintaxis de firestore.rules');

// 5) Emulador + pruebas
const r = spawnSync('firebase', ['emulators:exec', '--only', 'firestore,auth', '--project', 'demo-nido', 'node --import tsx --test tests-rules/auth.test.mts tests-rules/rules.test.mts'], { stdio: 'inherit', shell: process.platform === 'win32' });
if (r.status !== 0) {
  console.error('\n❌ Falló el emulador o alguna prueba. Registro del emulador (firestore-debug.log):');
  if (existsSync('firestore-debug.log')) console.error(readFileSync('firestore-debug.log', 'utf8').split('\n').slice(-40).join('\n'));
  else console.error('(no se generó firestore-debug.log: el emulador no llegó a arrancar; revisa Java y puertos)');
  process.exit(r.status ?? 1);
}
console.log('\n✅ Reglas verificadas en el emulador');
