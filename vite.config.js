import { defineConfig } from 'vite';
export default defineConfig({ root: 'src/client', build: { outDir: '../../dist', emptyOutDir: true, chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 } });
