import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = fileURLToPath(new URL('.', import.meta.url));

// ADR-0002, ADR-0019: Vite builds the SPA into dist/client, which the Node server serves; in development it proxies /api.
export default defineConfig({
  root: 'src/client',
  plugins: [react()],
  build: {
    outDir: '../../dist/client',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [repo] }, // src/common and shared/*.json (P-14)
    proxy: { '/api': 'http://localhost:5072' },
  },
});
