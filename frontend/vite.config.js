import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In development the SPA calls /api on its own origin; Vite proxies it to the gateway.
// Ports come from frontend/.env.local (written by scripts/setup-local.ps1) or the environment.
// changeOrigin stays false so the gateway sees the browser's Host, which matches the Origin header:
// its CSRF guard then accepts the request as same-origin whichever local address is used.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), 'VITE_DEV_'), ...process.env };
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '127.0.0.1', // never expose the dev server to the network
      port: Number(env.VITE_DEV_PORT) || 5173,
      strictPort: true,
      proxy: {
        '/api': { target: env.VITE_DEV_API_TARGET || 'http://127.0.0.1:5000', changeOrigin: false },
      },
    },
    preview: { host: '127.0.0.1' },
    test: {
      environment: 'node',
    },
  };
});
