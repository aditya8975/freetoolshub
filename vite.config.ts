import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
          pdf: ['pdf-lib', 'jspdf', 'pdfjs-dist'],
          office: ['mammoth', 'xlsx'],
          qr: ['qrcode', 'jsqr']
        }
      }
    }
  },
  test: {
    environment: 'jsdom',
    globals: true
  }
});
