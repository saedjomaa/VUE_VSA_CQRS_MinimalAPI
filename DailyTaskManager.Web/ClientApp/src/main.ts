import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'

const app = createApp(App)

app.use(createPinia())

// Before the first page is shown: are we still logged in from before (refresh cookie)?
// Waiting here means no page ever flashes "logged out" for a moment after a reload.
await useAuthStore().restoreSession()

app.use(router)

app.mount('#app')
