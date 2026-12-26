import './assets/main.css'

import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './router'
import { useAuthStore } from './stores/auth'
import { createToast } from './plugins/toast'
import { applySavedTheme } from './composables/useTheme'

applySavedTheme()

const app = createApp(App)

app.use(createPinia())

// Our own plugin: installs ONE toast service for the whole app (components use it with useToast()).
app.use(createToast())

// Before the first page is shown: are we still logged in from before (refresh cookie)?
// Waiting here means no page ever flashes "logged out" for a moment after a reload.
await useAuthStore().restoreSession()

app.use(router)

app.mount('#app')
