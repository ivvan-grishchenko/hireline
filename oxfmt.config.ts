import { defineConfig } from 'oxfmt';

export default defineConfig({
  semi: true,
  singleQuote: true,
  ignorePatterns: [
    'node_modules/**',
    'dist/**',
    '.turbo/**',
    '.opencode/**',
    '.github/**',
    '.husky/**',
    '.openchamber/**',
    'infra/**',
    'docs/**',
    '*.yaml',
  ],
  sortImports: {
    groups: [
      'type-import',
      'type-internal',
      ['value-builtin', 'value-external'],
      'value-internal',
      ['type-parent', 'type-sibling', 'type-index'],
      ['value-parent', 'value-sibling', 'value-index'],
      'unknown',
    ],
  },
  sortPackageJson: true,
  tabWidth: 2,
  trailingComma: 'all',
  useTabs: false,
});
