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
    globalSetup: ['test/setup/postgres.setup.ts', 'test/setup/redis.setup.ts'],
    globals: true,
    hookTimeout: 60_000, // container startup can be slow on first pull
    include: ['test/**/*.e2e-spec.ts'],
    root: './',
  },
});
