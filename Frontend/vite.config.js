import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// Une seule variable relie le frontend au backend : VITE_API_URL (.env en local, Render en production).
// Le navigateur appelle l'API directement : le CORS_ORIGIN du backend doit autoriser l'URL du frontend.
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  if (command === 'build' && !env.VITE_API_URL?.trim()) {
    console.warn('\n⚠  VITE_API_URL est vide : le site construit ne pourra pas joindre l’API.\n');
  }
  return {
    plugins: [react()],
    server: { port: 5173 },
    preview: { port: 4173 },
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
