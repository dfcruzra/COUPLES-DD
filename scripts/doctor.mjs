// Diagnóstico para principiantes: npm run doctor
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

let errors = 0, warns = 0;
const ok = (m) => console.log(`✅ ${m}`);
const warn = (m, how) => { warns++; console.log(`⚠️  ${m}${how ? `\n     → ${how}` : ''}`); };
const bad = (m, how) => { errors++; console.log(`❌ ${m}${how ? `\n     → ${how}` : ''}`); };
const run = (cmd) => { const r = spawnSync(cmd, { shell: true, encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim().split('\n')[0] : null; };
const parseEnv = (f) => Object.fromEntries(readFileSync(f, 'utf8').split(/\r?\n/).filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }));

console.log('\n🔎 Diagnóstico de Nido\n');

const major = +process.versions.node.split('.')[0];
if (major >= 24) ok(`Node.js ${process.versions.node}`);
else if (major >= 22) warn(`Node.js ${process.versions.node}: funciona, pero Expo SDK 58 recomienda Node 24 LTS`, 'Instala Node 24 LTS desde https://nodejs.org');
else bad(`Node.js ${process.versions.node} es muy antiguo`, 'Instala Node 24 LTS desde https://nodejs.org y vuelve a abrir la terminal');

if (existsSync('node_modules')) ok('Dependencias instaladas (node_modules)');
else bad('Faltan las dependencias', 'Ejecuta: npm install');

if (!existsSync('.env')) bad('No existe el archivo .env', 'Copia .env.example como .env y rellénalo (ver FINAL_SETUP.md, sección 3)');
else {
  const env = parseEnv('.env'), keys = Object.keys(parseEnv('.env.example'));
  const empty = keys.filter((k) => !env[k] || /^(tu|your|xxx|\.\.\.)/i.test(env[k]));
  if (empty.length) bad(`Faltan valores en .env: ${empty.join(', ')}`, 'Cópialos de Firebase (FINAL_SETUP.md, sección 3)');
  else ok('.env completo');
  if (env.EXPO_PUBLIC_FB_PROJECT_ID && /^demo-/.test(env.EXPO_PUBLIC_FB_PROJECT_ID)) warn('.env apunta a un proyecto "demo-"', 'Usa el ID de tu proyecto real de Firebase');
}

if (existsSync('.firebaserc')) ok('Proyecto Firebase seleccionado (.firebaserc)');
else warn('Aún no has elegido proyecto Firebase', 'Ejecuta: firebase use --add');

const app = JSON.parse(readFileSync('app.json', 'utf8')).expo;
if (/tuorg/.test(app.android?.package ?? '')) warn('El identificador sigue siendo com.tuorg.nido', 'Cámbialo en app.json (android.package e ios.bundleIdentifier) por uno tuyo, p. ej. com.tunombre.nido');
else ok(`Identificador: ${app.android.package}`);
if (existsSync('google-services.json')) ok('google-services.json presente (Android)');
else warn('Falta google-services.json', 'Solo hace falta para el build de Android con avisos remotos (FINAL_SETUP.md, sección 5)');
if (app.extra?.eas?.projectId) ok('Proyecto EAS enlazado');
else warn('Proyecto EAS sin enlazar', 'Ejecuta: eas init (necesario para avisos remotos de tu pareja; los recordatorios locales funcionan sin esto)');

for (const [name, cmd, how] of [
  ['Git', 'git --version', 'Instala Git: https://git-scm.com/download/win'],
  ['Firebase CLI', 'firebase --version', 'Ejecuta: npm install -g firebase-tools'],
  ['EAS CLI', 'eas --version', 'Ejecuta: npm install -g eas-cli'],
]) { const v = run(cmd); if (v) ok(`${name} ${v}`); else warn(`${name} no está instalado`, how); }

console.log(`\nResultado: ${errors} error(es), ${warns} aviso(s).`);
console.log(errors ? 'Corrige los ❌ antes de continuar.' : warns ? 'Puedes continuar; los ⚠️ se resuelven en el paso que indica cada uno.' : '¡Todo listo!');
process.exit(errors ? 1 : 0);
