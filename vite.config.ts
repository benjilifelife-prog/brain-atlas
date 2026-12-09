import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Relative asset paths, so the built site works from any folder (for example GitHub Pages).
  base: './',
  plugins: [react()],
  build: {
    // three and the React Three Fiber stack are large minified libraries (about 200 and
    // 300 kB gzipped); the app's own code is under 80 kB.
    chunkSizeWarningLimit: 900,
    rolldownOptions: {
      output: {
        // Libraries in their own files: they change rarely, so browsers keep them cached
        // when only the app changes.
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'r3f', test: /node_modules[\\/](@react-three|postprocessing|n8ao|camera-controls|three-stdlib|maath|troika)/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler|zustand|zod)[\\/]/ },
          ],
        },
      },
    },
  },
  resolve: {
    alias: {
      '@data': fileURLToPath(new URL('./data', import.meta.url)),
    },
  },
})
