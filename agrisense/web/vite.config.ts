import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: { proxy: { '/api': { target: 'http://127.0.0.1:8000', ws: true } } },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'recharts',
              test: /[\\/]node_modules[\\/]recharts/,
              priority: 20,
            },
            {
              name: 'leaflet',
              test: /[\\/]node_modules[\\/]leaflet/,
              priority: 20,
            },
            {
              name: 'framer-motion',
              test: /[\\/]node_modules[\\/]framer-motion/,
              priority: 20,
            },
            {
              name: 'i18n',
              test: /[\\/]node_modules[\\/](i18next|react-i18next)/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
})
