import { defineConfig } from 'tsdown';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  clean: true,
  dts: false, // types keep pointing at src/schema/index.ts
  entry: { 'user/index': 'src/user/index.ts' },
  format: 'esm',
  outDir: 'dist',
  platform: 'node',
  sourcemap: true,
});
