/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const repo = fileURLToPath(new URL('.', import.meta.url));

// ADR-0002: Vite builds the SPA into the API's wwwroot; in development it proxies /api to Kestrel.
export default defineConfig({
  root: 'src/client',
  plugins: [react()],
  build: {
    outDir: '../GeoAssets.Api/wwwroot',
    emptyOutDir: true,
  },
  server: {
    port: 5173,
    strictPort: true,
    fs: { allow: [repo] }, // shared/rules.json (P-14)
    proxy: { '/api': 'http://localhost:5072' },
  },
  test: {
    include: ['**/*.test.{ts,tsx}'],
  },
});
