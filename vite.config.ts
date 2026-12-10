import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  build: {
    // Rapier carries its WebAssembly inside its script (4.3 MB), loaded on its own only when the books are needed. The tests in
    // tests/budget.test.mjs hold every chunk to its own limit, so the build's general size warning is raised to just above it.
    chunkSizeWarningLimit: 4500,
    rolldownOptions: {
      output: {
        // the big libraries in files of their own, so a change to the theatre's code does not make a visitor fetch them again
        codeSplitting: {
          groups: [
            { name: 'three', test: /node_modules[\\/]three[\\/]/ },
            { name: 'react', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'r3f', test: /node_modules[\\/](@react-three|postprocessing|zustand)[\\/]/ },
          ],
        },
      },
    },
  },
})
