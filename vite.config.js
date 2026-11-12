import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { fileURLToPath, URL } from 'node:url'

// Em desenvolvimento, as chamadas para /api vão para o servidor em server/ (porta 3001).
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  // Testes do frontend (npm test). Os da API ficam em server/ e rodam com npm run test:server.
  test: {
    include: ['src/**/*.test.js'],
  },
  server: {
    proxy: {
      '/api': process.env.API_PROXY_TARGET || 'http://localhost:3001',
    },
  },
});
