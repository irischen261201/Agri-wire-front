import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  // 相對路徑：放在網域根目錄或子路徑都能開
  base: './',
  plugins: [react(), tailwindcss()],
})
