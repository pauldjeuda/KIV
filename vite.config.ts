/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: process.env.VITEST ? { alias: [{ find: /^react-router$/, replacement: new URL('./node_modules/react-router/dist/development/index.mjs', import.meta.url).pathname }, { find: /^react-router-dom$/, replacement: new URL('./node_modules/react-router-dom/dist/index.mjs', import.meta.url).pathname }] } : {},
  test: { server: { deps: { inline: [/@ionic/, /react-router/] } }, environment: 'jsdom', globals: true, setupFiles: ['./src/setupTests.ts'] },
});
