import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { localApiPlugin } from './server/localApiPlugin';

export default defineConfig(({ command }) => ({
  plugins: [
    react(),
    // Local dev API & mock data store only — never bundled into client JS or active during production build.
    ...(command === 'serve' ? [localApiPlugin()] : []),
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          pixi: ['pixi.js'],
          three: ['three'],
          gsap: ['gsap'],
          howler: ['howler'],
          supabase: ['@supabase/supabase-js'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: false,
  },
}));
