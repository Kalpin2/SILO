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
        maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      },
    }),
  ],
  test: {
    passWithNoTests: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
});
