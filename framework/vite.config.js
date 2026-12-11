import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    svelte(),
    VitePWA({
      strategies: 'generateSW',
      registerType: 'prompt',
      injectRegister: null,
      includeAssets: ['icons/icon.svg', 'icons/apple-touch-icon.png'],
      workbox: {
        globIgnores: ['**/flow-exercises/**'],
        runtimeCaching: [{
          urlPattern: ({ url }) => url.origin === self.location.origin && url.pathname.includes('/flow-exercises/'),
          handler: 'CacheFirst',
          options: {
            cacheName: 'flow-exercise-animations-v1',
            expiration: { maxEntries: 5000, maxAgeSeconds: 31536000 },
            cacheableResponse: { statuses: [0, 200] }
          }
        }]
      },
      manifest: {
        id: './',
        name: 'Forja Lab',
        short_name: 'Forja',
        description: 'Entrenamiento y progreso personal, guardados en este dispositivo.',
        lang: 'es',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        background_color: '#F5F5F7',
        theme_color: '#F5F5F7',
        icons: [
          { src: 'icons/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ]
      }
    })
  ],
  build: {
    target: 'es2022',
    sourcemap: false
  }
});
