import babel from '@rolldown/plugin-babel';
import tailwindcss from '@tailwindcss/vite';
import { tanstackStart } from '@tanstack/react-start/plugin/vite';
import viteReact, { reactCompilerPreset } from '@vitejs/plugin-react';
import rsc from '@vitejs/plugin-rsc';
import { nitro } from 'nitro/vite';
import { type PluginOption, defineConfig } from 'vite';

// oxlint-disable-next-line import/no-default-export
export default defineConfig({
  plugins: [
    tailwindcss(),
    tanstackStart({ importProtection: { behavior: 'error' }, rsc: { enabled: true } }),
    rsc(),
    viteReact(),
    babel({ presets: [reactCompilerPreset()] }),
    // nitro's plugin types come from a different vite copy; comparing them
    // against this app's Plugin types exhausts TS2321, so cast at the seam.
    nitro() as unknown as PluginOption,
  ],
  resolve: {
    tsconfigPaths: true,
  },
  server: {
    port: 3001,
  },
});
