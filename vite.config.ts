import { defineConfig } from 'vite'

export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.endsWith('/three.core.js')) return 'geometry'
          if (id.includes('/node_modules/three/')) return 'renderer'
        },
      },
    },
  },
})
