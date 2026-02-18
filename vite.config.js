import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '0.0.0.0',
      port: 8080,
      allowedHosts:['dash.wom.co.id'],
      proxy: {
      '/api': {
        target: 'http://127.0.0.1:3001',
        changeOrigin: true,
        secure: false,
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, res) => {
            console.error('Proxy Error:', err);
            res.writeHead(500, {
              'Content-Type': 'application/json',
            });
            res.end(JSON.stringify({ error: err.message }));
          });
        }
      },
'/db': {
          target: 'http://127.0.0.1:3001',  // Your local backend
          changeOrigin: true,
          secure: false,
        }
      }
    },
    define: {
      'process.env.VITE_BACKEND_URL': JSON.stringify('/db')
    }
  };
});