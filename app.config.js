const fs = require('node:fs');
const { publicHttps } = require('./config/release.cjs');

module.exports = ({ config }) => {
  const remotePushEnabled = process.env.COUPLES_ENABLE_REMOTE_PUSH === '1';
  const gs = process.env.GOOGLE_SERVICES_JSON || (fs.existsSync('./google-services.json') ? './google-services.json' : undefined);
  const links = Object.fromEntries(Object.entries({
    privacy: process.env.COUPLES_PRIVACY_URL,
    deletion: process.env.COUPLES_DELETE_ACCOUNT_URL,
    support: process.env.COUPLES_SUPPORT_URL,
  }).filter(([, url]) => publicHttps(url)));
  const iosId = config.ios?.bundleIdentifier;
  const plugins = (config.plugins ?? []).map((entry) => {
    if (!Array.isArray(entry)) return entry;
    const [name, options] = entry;
    if (name === 'expo-notifications') return [name, { ...options, enableRemoteNotifications: remotePushEnabled }];
    if (name === 'expo-widgets' && iosId) return [name, {
      ...options, bundleIdentifier: iosId + '.ExpoWidgetsTarget', groupIdentifier: 'group.' + iosId,
    }];
    return entry;
  });
  return {
    ...config,
    plugins,
    android: { ...config.android, ...(remotePushEnabled && gs ? { googleServicesFile: gs } : {}) },
    extra: { ...config.extra, remotePushEnabled, publicLinks: links },
  };
};
