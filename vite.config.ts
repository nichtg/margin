/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

export default defineConfig({
  plugins: [svelte()],
  worker: { format: 'es' },
  // Two pages: the landing page at `/` and the tool at `/app` (served from `app.html`).
  build: {
    chunkSizeWarningLimit: 510,
    rolldownOptions: {
      input: { landing: 'index.html', app: 'app.html' },
    },
  },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
