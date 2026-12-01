// Configuración dinámica: parte de app.json y solo añade google-services.json si EXISTE
// (archivo local, o la variable de archivo GOOGLE_SERVICES_JSON de EAS). Así `expo export`/`expo config` funcionan sin él;
// solo se necesita para los avisos remotos de Android (FCM). No se inventa ni se falsifica el archivo.
const fs = require('fs');

module.exports = ({ config }) => {
  const gs = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);
  return gs ? { ...config, android: { ...config.android, googleServicesFile: gs } } : config;
};
