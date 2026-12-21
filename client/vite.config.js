import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In development, requests to /api are forwarded to the Express server,
// so the frontend can call fetch('/api/...') without CORS issues.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // 127.0.0.1 (not "localhost") because the API listens on IPv4 loopback only.
      '/api': 'http://127.0.0.1:5000',
    },
  },
});
