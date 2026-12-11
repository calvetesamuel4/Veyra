import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // El navegador integrado no admite el WebSocket de HMR; la app funciona
    // normalmente y se actualiza con una recarga cuando se modifica código.
    hmr: false,
  },
});
