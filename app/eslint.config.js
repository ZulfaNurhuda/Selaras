const { defineConfig } = require('eslint/config');
const expo = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expo,
  {
    rules: { 'no-console': ['warn', { allow: ['warn', 'error'] }] },
  },
  { ignores: ['dist/*', 'src/api/schema.d.ts', 'coverage/*'] },
]);
