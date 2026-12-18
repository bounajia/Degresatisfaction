import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // les appels /api sont redirigés vers le backend Spring Boot
    proxy: { '/api': process.env.API_URL || 'http://localhost:8090' },
  },
});
