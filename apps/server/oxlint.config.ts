import { baseConfig } from '@hireline/oxlint-config/base';
import { defineConfig } from 'oxlint';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  env: { node: true },
  extends: [baseConfig],
  ignorePatterns: ['node_modules/**', 'dist/**', '.turbo/**'],
  overrides: [
    {
      files: ['**/*.spec.ts', 'test/**'],
      rules: {
        'typescript/no-floating-promises': 'off',
        'typescript/no-unsafe-type-assertion': 'off',
        'typescript/unbound-method': 'off',
      },
    },
  ],
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'node', 'promise', 'vitest'],
  rules: {
    'import/extensions': [
      'error',
      'ignorePackages',
      {
        decorator: 'always',
        ts: 'never',
        tsx: 'never',
      },
    ],
    'typescript/no-generated-empty-object-type': 'off',
  },
});
