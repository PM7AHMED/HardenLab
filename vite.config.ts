import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/**
 * The desktop 3D scenes (src/scenes with three.js, React Three Fiber and drei) are only loaded on desktop, through
 * a dynamic import. Their chunks are named 'scene-*' and kept out of the service worker's precache, so a phone
 * installing the PWA never downloads them; on desktop they are cached at runtime when first used.
 */
/** only src/scenes imports these (src/components/scene/importGraph.test.tsx), so a chunk that holds one is a scene chunk */
export const SCENE_MODULE = /[\\/](src[\\/]scenes|node_modules[\\/](three|@react-three))[\\/]/;
export const SCENE_CHUNK_GLOB = '**/scene-*.js';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'مختبر قابلية التصليد',
        short_name: 'HardenLab',
        lang: 'ar',
        dir: 'rtl',
        start_url: '/',
        display: 'standalone',
        background_color: '#F3F5F7',
        theme_color: '#F3F5F7',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
      workbox: {
        // course PDFs must never be precached or bundled; the desktop 3D chunks are not precached either
        globPatterns: ['**/*.{js,css,html,svg,woff2}'],
        globIgnores: ['**/*.pdf', SCENE_CHUNK_GLOB],
        runtimeCaching: [
          {
            urlPattern: /\/assets\/scene-[^/]+\.js$/,
            handler: 'CacheFirst',
            options: { cacheName: 'hardenlab-scenes', expiration: { maxEntries: 24 } },
          },
        ],
      },
    }),
  ],
  build: {
    rolldownOptions: {
      output: {
        chunkFileNames: (chunk) =>
          chunk.moduleIds.some((id) => SCENE_MODULE.test(id)) ? 'assets/scene-[name]-[hash].js' : 'assets/[name]-[hash].js',
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
