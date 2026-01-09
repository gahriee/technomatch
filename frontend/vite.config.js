import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    assetsInclude: ['**/*.xlsx', '**/*.xls', '**/*.csv'], // Include common spreadsheet types
  },
  // --- OR THIS TOP-LEVEL assetsInclude (depending on your Vite version/setup) ---
  assetsInclude: ['**/*.xlsx', '**/*.xls', '**/*.csv'],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})
