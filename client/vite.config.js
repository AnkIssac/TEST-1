import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The client proxies real-time and API traffic to the Express server (port 3001)
// during development so the browser only ever talks to the Vite dev server.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
});
