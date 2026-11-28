import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages project site: https://matibh.github.io/models-workshop/
export default defineConfig({
  base: '/models-workshop/',
  plugins: [react()],
})
