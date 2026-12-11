import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://127.0.0.1:4000',
    },
  },
  test: {
    environment: 'node',
    testTimeout: 30000,
    hookTimeout: 120000,
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
});
