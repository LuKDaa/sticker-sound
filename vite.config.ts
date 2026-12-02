import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Rutas relativas para que funcione también en GitHub Pages (/SoundSticker/)
  base: './',
  plugins: [react()],
  // Escuchar en todas las interfaces para poder abrir la app desde otra
  // maquina o desde el celular dentro de la misma red.
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
  },
  optimizeDeps: {
    // El worker de ffmpeg.wasm se sirve como archivo estático, no se pre-bundelea
    exclude: ['@ffmpeg/ffmpeg', '@ffmpeg/util'],
  },
  build: {
    target: 'es2022',
  },
})
