import { baseConfig } from '@hireline/oxlint-config/base';
import { defineConfig } from 'oxlint';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  extends: [baseConfig],
  ignorePatterns: ['node_modules/**', 'dist/**', '.turbo/**'],
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import', 'promise', 'vitest'],
});
