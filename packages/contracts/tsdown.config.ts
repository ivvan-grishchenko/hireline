import { defineConfig } from 'tsdown';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  clean: true,
  deps: { neverBundle: [/^zod(\/.*)?$/, /^@hireline\/database(\/.*)?$/] },
  dts: false, // types keep pointing at src/<entry>/index.ts
  entry: {
    'auth/index': 'src/auth/index.ts',
    'error/index': 'src/error/index.ts',
    'refresh-token/index': 'src/refresh-token/index.ts',
    'user/index': 'src/user/index.ts',
  },
  format: 'esm',
  outDir: 'dist',
  platform: 'node',
  sourcemap: true,
});
