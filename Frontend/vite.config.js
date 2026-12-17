import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// En développement, /api est relayé vers NestJS (FT_BACKEND_URL) : aucun souci de CORS.
// En production (Render), VITE_API_URL pointe directement vers l'API.
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = {
    '/api': { target: env.FT_BACKEND_URL || 'http://127.0.0.1:3001', changeOrigin: true },
  };
  return {
    plugins: [react()],
    server: { port: 5173, proxy },
    preview: { port: 4173, proxy },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          // Bibliothèques séparées : mises en cache plus longtemps que le code applicatif.
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react';
            if (id.includes('lucide-react')) return 'icons';
            return 'vendor'; // recharts, d3 et dépendances
          },
        },
      },
      chunkSizeWarningLimit: 600,
    },
  };
});
