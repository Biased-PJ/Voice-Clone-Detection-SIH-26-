import { defineConfig } from 'vite';

export default defineConfig({
  assetsInclude: ['**/*.glb', '**/*.mp3'],
  server: {
    port: 5173,
    strictPort: false,
  },
});
