import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Size budget (kB, minified). The largest chunk is MapLibre itself
    // (~1.1 MB), loaded lazily beside the app; the app chunk is ~510 kB,
    // mostly the curated city data. Raise this only deliberately.
    chunkSizeWarningLimit: 1150,
    rollupOptions: {
      treeshake: {
        // The component CSS Modules intentionally use :global() selectors
        // (the design system predates the port and its class names are the
        // contract with the vendor map helpers). Their style objects are
        // referenced but carry no local classes, so Rollup would otherwise
        // tree-shake the modules — and their CSS — out of the build.
        moduleSideEffects: 'no-external',
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
});
