import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  clearScreen: false,
  server: {
    port: 3000,
    strictPort: true,
  },
  define: {
    'import.meta.env.VITE_HIDE_WINDOWS_EXPORT': JSON.stringify('true'),
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    target: 'chrome120',
    cssMinify: true,
    reportCompressedSize: false,
  },
});
