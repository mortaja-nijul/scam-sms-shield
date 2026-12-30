import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  // The standalone preview build is opened from a sub path, so it uses
  // relative asset URLs. The normal build is served from the site root.
  base: mode === 'preview-page' ? './' : '/',
  server: { port: 5173 },
}))
