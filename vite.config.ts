import { defineConfig } from 'vite';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [tailwindcss()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'vendor-firebase',
              test: /node_modules\/(@firebase|firebase)\//,
            },
            {
              name: 'vendor-lucide',
              test: /node_modules\/lucide\//,
            },
          ],
        },
      },
    },
  },
});
