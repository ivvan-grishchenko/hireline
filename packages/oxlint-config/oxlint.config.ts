import { defineConfig } from 'oxlint';

// @ts-ignore
// oxlint-disable-next-line import/extensions
import { baseConfig } from './base.ts';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  extends: [baseConfig],
  plugins: ['eslint', 'typescript', 'unicorn', 'oxc', 'import'],
});
