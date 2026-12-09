import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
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
