import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Local development uses /. GitHub Actions passes the Pages path with --base.
// The Mac app build (--mode=desktop) leaves out the /product/ landing page and its media.
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      input: {
        app: fileURLToPath(new URL('./index.html', import.meta.url)),
        ...(mode === 'desktop' ? {} : { product: fileURLToPath(new URL('./product/index.html', import.meta.url)) }),
      },
    },
  },
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
}))
