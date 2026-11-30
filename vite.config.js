import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { authApi } from './server/auth.js'

export default defineConfig({
  plugins: [react(), authApi()],
})
//jsix помогате писать внутри скррипта
