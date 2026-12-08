import { defineConfig } from 'vitest/config'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// `vite build --mode native` dipakai untuk Android (Capacitor) dan desktop (Electron).
// Keduanya memuat berkas dari penyimpanan lokal, jadi base relatif, router memakai hash,
// dan PWA (service worker) dimatikan karena tidak diperlukan di sana.
export default defineConfig(({ mode }) => ({
  base: mode === 'native' ? './' : '/',
  plugins: [
    vue(),
    tailwindcss(),
    VitePWA({
      disable: mode === 'native',
      registerType: 'prompt', // pembaruan tidak memuat ulang sendiri; pengguna yang memilih (lihat src/pwa.ts)
      injectRegister: false, // pendaftaran dilakukan manual di src/pwa.ts
      includeAssets: ['logo.svg'],
      manifest: {
        id: '/',
        name: 'GoSave',
        short_name: 'GoSave',
        description: 'Catat tabungan siswa dengan mudah.',
        lang: 'id',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        background_color: '#FBF7F1',
        theme_color: '#2F6BFF',
        categories: ['finance', 'education'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          // Versi maskable: logo diperkecil ke zona aman supaya tidak terpotong saat ikon dibulatkan sistem
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,webmanifest}'],
        navigateFallback: 'index.html', // semua alamat (/nasabah, /unduh, dst.) dilayani dari index.html saat offline
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  test: {
    environment: 'node',
    setupFiles: ['fake-indexeddb/auto'],
  },
}))
