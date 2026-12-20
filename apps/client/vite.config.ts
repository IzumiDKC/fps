import { defineConfig } from 'vite'
export default defineConfig({
  server: {
    proxy: {
      '/game': { target: 'ws://127.0.0.1:3100', ws: true, changeOrigin: false },
      '/health': 'http://127.0.0.1:3100',
    },
  },
})
