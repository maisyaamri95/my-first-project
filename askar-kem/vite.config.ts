import { defineConfig } from 'vite';

// Relative base so the built game works from any folder (artifact, GitHub Pages, file host).
export default defineConfig({
  base: './',
  assetsInclude: ['**/*.glb', '**/*.bin'],
  build: { chunkSizeWarningLimit: 6000 },
});
