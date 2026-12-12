import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [
    swc.vite({
      jsc: {
        parser: { decorators: true, syntax: 'typescript' },
        transform: { decoratorMetadata: true, legacyDecorator: true },
      },
      module: { type: 'es6' },
    }),
  ],
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    coverage: {
      exclude: [
        '**/node_modules/**',
        '**/dist/**',
        '**/*.config.ts',
        '**/config.ts',
        '**/*.d.ts',
        '**/*.index.ts',
        '**/*.interface.ts',
        '**/*.enum.ts',
        '**/*.type.ts',
        '**/*.provider.ts',
        '**/*.module.ts',
        '**/*.dto.ts',
        'src/main.ts',
        'src/instrumentation.ts',
        'src/openapi.ts',
        '**/*.spec.ts',
      ],
      include: ['src/**/*.ts'],
      provider: 'v8',
      thresholds: { branches: 80, functions: 80, lines: 80, statements: 80 },
    },
    globals: true,
    include: ['src/**/*.spec.ts'],
    root: './',
    setupFiles: ['test/matchers/chain-mock.matchers.ts'],
  },
});
