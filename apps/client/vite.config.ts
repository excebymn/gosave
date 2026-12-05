import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

// `vite build --mode native` dipakai untuk Android (Capacitor) dan desktop (Electron).
// Keduanya memuat berkas dari penyimpanan lokal, jadi base relatif dan router memakai hash.
export default defineConfig(({ mode }) => ({
  base: mode === 'native' ? './' : '/',
  plugins: [vue(), tailwindcss()],
  test: {
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
}))
