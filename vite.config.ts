import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        newtab: resolve(__dirname, 'index.html'),
        background: resolve(__dirname, 'src/background.ts'),
      },
      output: {
        // Keep background.js at the root of dist/ so manifest.json can reference it
        entryFileNames: (chunkInfo) =>
          chunkInfo.name === 'background' ? '[name].js' : 'assets/[name].js',
        chunkFileNames: 'assets/[name].js',
        assetFileNames: 'assets/[name].[ext]',
        // background.ts must be a self-contained IIFE — no module imports
        format: 'es',
      },
    },
  },
})
