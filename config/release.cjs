// Pure validation shared by local preflight, EAS and the Expo app config.
const REQUIRED_FIREBASE = [
  'EXPO_PUBLIC_FB_API_KEY', 'EXPO_PUBLIC_FB_AUTH_DOMAIN', 'EXPO_PUBLIC_FB_PROJECT_ID',
  'EXPO_PUBLIC_FB_SENDER_ID', 'EXPO_PUBLIC_FB_APP_ID',
];
const LEGACY_ID = 'com.tuorg.nido';
const nativeId = (value) => typeof value === 'string' && /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(value);
function publicHttps(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.hostname.includes('.')
      && !/^(localhost|127\.|10\.|192\.168\.|example\.)/.test(url.hostname)
      && !url.hostname.endsWith('.test');
  } catch { return false; }
}

function validate({ env, expo, target, store = false, storeLinks = store, allowDemo = false, services }) {
  const errors = [];
  const values = Object.fromEntries(REQUIRED_FIREBASE.map((key) => [key, env[key]?.trim()]));
  const [apiKey, authDomain, projectId, sender, appId] = REQUIRED_FIREBASE.map((key) => values[key]);
  for (const key of REQUIRED_FIREBASE) if (!values[key]) errors.push('Falta ' + key + '.');
  if (!allowDemo && ((projectId && projectId.startsWith('demo-')) || /^(demo|ci-only|test|placeholder)/i.test(apiKey ?? ''))) {
    errors.push('Las coordenadas de Firebase son ficticias: usa el proyecto real o uno de pruebas en Spark.');
  }
  if (projectId && !/^[a-z][a-z0-9-]{4,29}$/.test(projectId)) errors.push('EXPO_PUBLIC_FB_PROJECT_ID no parece un ID de proyecto Firebase.');
  if (authDomain && !/^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}$/i.test(authDomain)) errors.push('EXPO_PUBLIC_FB_AUTH_DOMAIN debe ser un dominio, sin https:// ni ruta.');
  if (sender && !/^\d+$/.test(sender)) errors.push('EXPO_PUBLIC_FB_SENDER_ID debe ser numérico (sin comillas como parte del valor).');
  if (appId && sender && (!/^1:\d+:web:[a-zA-Z0-9]+$/.test(appId) || appId.split(':')[1] !== sender)) {
    errors.push('EXPO_PUBLIC_FB_APP_ID debe ser de la app web del mismo proyecto que EXPO_PUBLIC_FB_SENDER_ID.');
  }
  for (const [label, id] of [['android.package', expo.android?.package], ['ios.bundleIdentifier', expo.ios?.bundleIdentifier]]) {
    if (!nativeId(id)) errors.push(label + ' necesita un identificador válido.');
    if (store && id === LEGACY_ID) errors.push(label + ' todavía usa el identificador de prueba ' + LEGACY_ID + '.');
  }
  const remote = env.COUPLES_ENABLE_REMOTE_PUSH === '1';
  if (remote && target !== 'ios') {
    if (!services) errors.push('Para push Android, falta el archivo google-services.json.');
    else {
      if (services.project_info?.project_id !== projectId || String(services.project_info?.project_number) !== sender) {
        errors.push('google-services.json no corresponde al proyecto Firebase del SDK web.');
      }
      if (!Array.isArray(services.client) || !services.client.some((entry) => entry?.client_info?.android_client_info?.package_name === expo.android?.package)) {
        errors.push('google-services.json no contiene android.package; vuelve a registrar o descarga la aplicación correcta.');
      }
    }
  }
  const links = [
    ['COUPLES_PRIVACY_URL', env.COUPLES_PRIVACY_URL],
    ['COUPLES_DELETE_ACCOUNT_URL', env.COUPLES_DELETE_ACCOUNT_URL],
    ['COUPLES_SUPPORT_URL', env.COUPLES_SUPPORT_URL],
  ];
  for (const [key, value] of links) if ((storeLinks || value) && !publicHttps(value)) errors.push(key + ' debe ser una URL HTTPS pública y real.');
  return errors;
}

module.exports = { validate, publicHttps, nativeId, LEGACY_ID };
