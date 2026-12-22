import { defineConfig } from 'vite';
// base './' lets the same build run on Firebase Hosting, GitHub Pages or a sub-folder.
export default defineConfig({ base: './', build: { target: 'es2022', chunkSizeWarningLimit: 1200 } });
