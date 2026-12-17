/// <reference types='vitest' />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nxViteTsPaths } from '@nx/vite/plugins/nx-tsconfig-paths.plugin';
import { nxCopyAssetsPlugin } from '@nx/vite/plugins/nx-copy-assets.plugin';
import path from 'node:path';

export default defineConfig(({ mode }) => ({
  root: import.meta.dirname,
  cacheDir: '../node_modules/.vite/react-mfe-chat-ia',
  server: {
    port: 3002,
    host: 'localhost',
  },
  preview: {
    port: 3002,
    host: 'localhost',
  },
  plugins: [react(), nxViteTsPaths(), nxCopyAssetsPlugin(['*.md'])],
  resolve: {
    alias: {
      '@nx-workspace/shared-i18n': path.resolve(import.meta.dirname, '../../libs/shared/i18n/src/index.ts'),
    },
  },
  // Uncomment this if you are using workers.
  // worker: {
  //   plugins: () => [ nxViteTsPaths() ],
  // },
  build: {
    outDir: '../dist/react-mfe-chat-ia',
    emptyOutDir: true,
    reportCompressedSize: true,
    sourcemap: mode === 'development',
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
}));
