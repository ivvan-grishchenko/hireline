import { defineConfig } from 'oxlint';

export const baseConfig = defineConfig({
  categories: { correctness: 'error', perf: 'warn', suspicious: 'warn' },
  options: {
    maxWarnings: 10,
    typeAware: true,
    typeCheck: true,
  },
  rules: {
    'class-methods-use-this': 'off',
    'func-style': ['error', 'expression'],
    'import/exports-last': 'error',
    'import/extensions': ['error', 'never'],
    'import/newline-after-import': 'error',
    'import/no-default-export': 'error',
    'import/no-duplicates': ['error', { considerQueryString: true }],
    'import/no-unassigned-import': ['warn', { allow: ['reflect-metadata', 'dotenv/config'] }],
    'import/prefer-default-export': 'off',
    'no-console': 'warn',
    'no-debugger': 'error',
    'no-underscore-dangle': [
      'error',
      {
        allow: ['__dirname'],
      },
    ],
    'no-unused-vars': [
      'error',
      {
        argsIgnorePattern: '^_',
        destructuredArrayIgnorePattern: '^_',
        ignoreRestSiblings: true,
      },
    ],
    'no-var': 'error',
    'sort-imports': ['error', { ignoreDeclarationSort: true }],
    'sort-keys': [
      'error',
      'asc',
      { allowLineSeparatedGroups: true, caseSensitive: true, natural: false },
    ],
    'typescript/consistent-return': 'off',
    'typescript/consistent-type-imports': [
      'error',
      {
        fixStyle: 'separate-type-imports',
        prefer: 'type-imports',
      },
    ],
    'typescript/no-explicit-any': 'error',
    'typescript/no-extraneous-class': [
      'error',
      { allowStaticOnly: true, allowWithDecorator: true },
    ],
    'typescript/no-misused-promises': 'error',
    'typescript/no-non-null-assertion': 'error',
    'typescript/no-unsafe-call': 'error',
    'typescript/no-unsafe-enum-assignment': 'off',
    'typescript/no-unsafe-member-access': 'error',
    'typescript/no-unsafe-type-assertion': 'off',
    'typescript/return-await': ['error', 'in-try-catch'],
    'typescript/unbound-method': 'error',
  },
});
