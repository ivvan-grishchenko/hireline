import { defineConfig } from 'oxfmt';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  ignorePatterns: ['node_modules/**', 'dist/**', '.turbo/**', 'src/routeTree.gen.ts'],
  semi: true,
  singleQuote: true,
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
