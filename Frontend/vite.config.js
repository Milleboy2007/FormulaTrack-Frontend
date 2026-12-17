import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    server: {
      port: 5173,
      proxy: {
        '/api': { target: env.FT_BACKEND_URL || 'http://127.0.0.1:3001', changeOrigin: true },
      },
    },
    preview: {
      proxy: {
        '/api': { target: env.FT_BACKEND_URL || 'http://127.0.0.1:3001', changeOrigin: true },
      },
    },
  };
});
