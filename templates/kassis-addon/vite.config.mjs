import { createRequire } from 'node:module';
import { defineConfig } from 'vite';

const externals = createRequire(import.meta.url)('@kassis/addon-sdk/browser-externals.json');

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  build: {
    outDir: 'frontend/dist',
    emptyOutDir: true,
    lib: {
      entry: 'src/ui/index.ts',
      formats: ['es'],
      fileName: () => 'index.js',
    },
    rollupOptions: {
      external: Object.keys(externals),
    },
  },
});
