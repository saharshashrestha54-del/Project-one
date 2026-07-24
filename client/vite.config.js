import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Group heavy third-party libraries into their own cacheable vendor chunks so
// a change to app code doesn't bust the vendor cache. Returns a chunk name
// based on which library a module belongs to (Rolldown expects a function).
function manualChunks(id) {
  if (!id.includes('node_modules')) return
  if (/[\\/]node_modules[\\/](react|react-dom|react-router-dom)[\\/]/.test(id)) return 'react-vendor'
  if (/[\\/]node_modules[\\/](@reduxjs[\\/]toolkit|react-redux)[\\/]/.test(id)) return 'redux-vendor'
  if (/[\\/]node_modules[\\/](date-fns|react-datepicker|nepali-date-converter)[\\/]/.test(id)) return 'date-vendor'
  if (/[\\/]node_modules[\\/](lucide-react|react-hot-toast)[\\/]/.test(id)) return 'ui-vendor'
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks,
      },
    },
    // Raise the warning threshold slightly since vendor chunks are expected.
    chunkSizeWarningLimit: 700,
  },
})
