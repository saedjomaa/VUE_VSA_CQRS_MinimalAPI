import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// The ASP.NET Core API in development (Properties/launchSettings.json, profile "http").
const apiUrl = 'http://localhost:5200'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue(), vueDevTools()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    // Must match SpaProxyServerUrl in DailyTaskManager.Web.csproj. strictPort: fail instead of
    // silently moving to 5174, which SpaProxy would never find.
    port: 5173,
    strictPort: true,
    // The Vue app calls "/api/..." on its own address (5173); Vite forwards those requests to the API.
    // Same origin for the browser: no CORS needed, and the same URLs work after publish (API serves Vue).
    proxy: {
      '/api': {
        target: apiUrl,
        changeOrigin: true,
      },
    },
  },
})
