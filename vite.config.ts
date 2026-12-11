import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    // Size budget (kB, minified). The largest chunk is MapLibre itself
    // (~1.1 MB), loaded lazily beside the app; the app chunk is ~510 kB,
    // mostly the curated city data. Raise this only deliberately.
    chunkSizeWarningLimit: 1150,
    // CSS Modules here use :global() selectors, so a component's `styles`
    // object only keeps its stylesheet in the bundle if the component uses
    // a class from it (each has `styles.modRoot` or similar). An unused
    // import is tree-shaken with its CSS; scripts/assert-bundle.mjs fails
    // the build if any module's styles go missing.
  },
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'],
  },
});
