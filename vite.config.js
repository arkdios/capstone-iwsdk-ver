/**
 * Copyright (c) Meta Platforms, Inc. and affiliates.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */
import { iwsdkDev } from '@iwsdk/vite-plugin-dev';
import { defineConfig } from 'vite';
export default defineConfig({
    // The emulator settings live in iwsdk.config.json (dev.emulator): IWSDK refuses them here.
    // "injectOnBuild": true and "activation": "always" put the emulator (IWER) in the built site, so a
    // desktop with no headset can press Enter VR on GitHub Pages too. A real Quest browser is skipped,
    // so a headset keeps its own WebXR.
    plugins: [iwsdkDev()],
    server: {
        host: '0.0.0.0',
        port: 8081,
        open: false,
        // John's backend runs on http://127.0.0.1:8000. In `npm run dev` the page asks /rag/ask on its
        // own address and Vite passes it on, so the browser needs no CORS or mixed-content rules.
        proxy: { '/rag': { target: 'http://127.0.0.1:8000', changeOrigin: true, rewrite: (path) => path.replace(/^\/rag/, '') } },
    },
    preview: {
        proxy: { '/rag': { target: 'http://127.0.0.1:8000', changeOrigin: true, rewrite: (path) => path.replace(/^\/rag/, '') } },
    },
    build: {
        outDir: 'dist',
        sourcemap: process.env.NODE_ENV !== 'production',
        target: 'esnext',
        rollupOptions: { input: './index.html' },
    },
    esbuild: { target: 'esnext' },
    // @drawcall/uikitml otherwise pulls a second three/@pmndrs/uikit graph
    // (its own three vs the app's super-three alias). Duplicate Component classes break
    // instanceof checks → "Only pmndrs/uikit components can be added as children".
    resolve: {
        dedupe: [
            'three',
            '@pmndrs/uikit',
            '@pmndrs/uikit-horizon',
            '@pmndrs/uikit-lucide',
        ],
    },
    optimizeDeps: {
        exclude: ['@babylonjs/havok'],
        include: [
            'three',
            '@pmndrs/uikit',
            '@pmndrs/uikit-horizon',
            '@pmndrs/uikit-lucide',
            '@drawcall/uikitml',
        ],
        esbuildOptions: { target: 'esnext' },
    },
    publicDir: 'public',
    base: './',
});
