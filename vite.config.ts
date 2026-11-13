import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// host: true so a phone on the same Wi-Fi can open http://<pc-ip>:5175
export default defineConfig({
  plugins: [react()],
  build: { chunkSizeWarningLimit: 900 },
  server: { port: 5175, strictPort: true, host: true },
  preview: { port: 5175, strictPort: true, host: true },
})
