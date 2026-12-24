import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vitest/config';

function stripBundledMlAssets(): Plugin {
  return {
    name: 'strip-bundled-ml-assets',
    generateBundle(_options, bundle) {
      for (const fileName of Object.keys(bundle)) {
        const lower = fileName.toLowerCase();
        if (
          lower.endsWith('.wasm') ||
          lower.endsWith('.onnx') ||
          lower.endsWith('.traineddata')
        ) {
          delete bundle[fileName];
        }
      }
    },
  };
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    stripBundledMlAssets(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'SILO',
        short_name: 'SILO',
        description: 'Local-first digital wardrobe, 2D parametric avatar studio, and offline outfit recommender.',
        theme_color: '#FFFFFF',
        background_color: '#FFFFFF',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        icons: [
          {
            src: '/brand/silo-favicon.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/brand/silo-pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,ico,woff2}'],
        globIgnores: ['**/ort*', '**/tesseract*', '**/gradio*'],
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        runtimeCaching: [
          {
            urlPattern: /\/assets\/(?:ort|tesseract|gradio).*\.(?:m?js)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'silo-lazy-ml-chunks',
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/staticimgly\.com\/@imgly\/background-removal-data\//i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'silo-imgly-cdn-models',
              expiration: {
                maxEntries: 32,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/tesseract\.js/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'silo-tesseract-cdn-models',
              expiration: {
                maxEntries: 16,
                maxAgeSeconds: 60 * 60 * 24 * 30,
              },
            },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/tesseract.js')) {
            return 'tesseract-ocr';
          }
          if (id.includes('node_modules/@gradio/client')) {
            return 'gradio-client';
          }
          return undefined;
        },
      },
    },
  },
  test: {
    passWithNoTests: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
