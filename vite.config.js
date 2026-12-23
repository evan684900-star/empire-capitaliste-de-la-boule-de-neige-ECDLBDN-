import { defineConfig } from 'vite';

export default defineConfig({
  build: { target: 'es2022', chunkSizeWarningLimit: 700 }, // Three.js pèse l'essentiel du paquet
});
