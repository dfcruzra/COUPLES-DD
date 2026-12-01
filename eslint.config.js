const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  { ignores: ['dist/*', '.tmp-export/*', 'node_modules/*', 'android/*', 'ios/*'] },
]);
