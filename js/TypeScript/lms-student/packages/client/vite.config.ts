import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.CLIENT_PORT ?? 5173),
    proxy: {
      '/api': 'http://localhost:4000',
      '/fake-certmint': 'http://localhost:4000',
      '/fake-paygate': 'http://localhost:4000',
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: [],
  },
});
