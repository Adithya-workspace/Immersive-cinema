import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), mode === 'standalone' && viteSingleFile()],
  server: { port: 5173, proxy: { '/api': 'http://localhost:8787' } },
  build: mode === 'standalone' ? { outDir: 'dist-standalone', chunkSizeWarningLimit: 4000 } : mode === 'web' ? { outDir: 'dist-web', chunkSizeWarningLimit: 1200 } : { chunkSizeWarningLimit: 1200 },
}));
