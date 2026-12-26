<script setup lang="ts">
import { ref, watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'
import BaseModal from '@/components/BaseModal.vue'
import ErrorBoundary from '@/components/ErrorBoundary.vue'
import ThemeToggle from '@/components/ThemeToggle.vue'
import ToastContainer from '@/components/ToastContainer.vue'
import { provideTheme } from '@/composables/useTheme'
import { useNotifications } from '@/features/notifications/useNotifications'
import { useToast } from '@/plugins/toast'

const auth = useAuthStore()
const toast = useToast()
const { user, isAuthenticated, isAdmin } = storeToRefs(auth)
const route = useRoute()
const router = useRouter()

// Makes the theme available to every component below (they take it with useTheme()).
provideTheme()

// Live notifications as toasts, on every page. App.vue is always on screen, so the connection stays open.
useNotifications()

// "Log out" first asks for confirmation in a modal.
const isLogoutOpen = ref(false)

async function logout(): Promise<void> {
  isLogoutOpen.value = false
  await auth.logout()
  await router.push({ name: 'login' })
  toast.info('You have logged out.')
}

// The guard runs only when the user NAVIGATES. If the session ends while they stay on a page (the refresh
// token expired, or they logged out in another tab), this sends them to the login page right away.
watch(isAuthenticated, (loggedIn) => {
  if (!loggedIn && !route.meta.public) {
    void router.replace({ name: 'login', query: { redirect: route.fullPath } })
  }
})
</script>

<template>
  <header class="app-header">
    <RouterLink :to="{ name: 'dashboard' }" class="brand">Daily Task Manager</RouterLink>

    <!-- RouterLink: a link that changes the page WITHOUT reloading it. It adds the class
         "router-link-active" to the link of the current page (styled below). -->
    <nav v-if="isAuthenticated" class="main-nav">
      <RouterLink :to="{ name: 'dashboard' }">Dashboard</RouterLink>
      <RouterLink :to="{ name: 'projects' }">Projects</RouterLink>
      <RouterLink :to="{ name: 'tags' }">Tags</RouterLink>
      <RouterLink v-if="isAdmin" :to="{ name: 'admin-users' }">Users</RouterLink>
    </nav>

    <div class="account">
      <ThemeToggle />
      <template v-if="isAuthenticated">
        <span class="user-name">{{ user?.fullName }}</span>
        <button type="button" @click="isLogoutOpen = true">Log out</button>
      </template>
      <template v-else>
        <RouterLink :to="{ name: 'login' }">Log in</RouterLink>
        <RouterLink :to="{ name: 'register' }">Register</RouterLink>
      </template>
    </div>
  </header>

  <main class="app-main">
    <!-- The page of the current address is shown here. If it breaks, only this part shows an error. -->
    <ErrorBoundary>
      <RouterView />
    </ErrorBoundary>
  </main>

  <BaseModal v-model="isLogoutOpen" title="Log out?">
    <p>You will need to log in again to see your tasks.</p>
    <template #footer>
      <button type="button" @click="isLogoutOpen = false">Cancel</button>
      <button type="button" class="danger" @click="logout">Log out</button>
    </template>
  </BaseModal>

  <!-- Every BaseModal is drawn here (its <Teleport defer to="#modals">), after the rest of the page.
       The only fixed id in the app: there is exactly one modal container. -->
  <div id="modals"></div>

  <!-- The toasts of every page are drawn here (see src/plugins/toast.ts). -->
  <ToastContainer />
</template>

<style scoped>
.app-header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 1.5rem;
  padding-block: 0.75rem;
  padding-inline: 1.5rem;
  border-block-end: 1px solid var(--color-border);
  background: var(--color-background-soft);
}

.brand {
  color: var(--color-heading);
  font-weight: 600;
}

.main-nav {
  display: flex;
  gap: 1rem;
}

.main-nav a {
  color: var(--color-text-muted);
}

.main-nav a.router-link-exact-active {
  color: var(--color-primary);
}

.account {
  display: flex;
  align-items: center;
  gap: 1rem;
  /* Pushes the account box to the END of the line: the right in English, the left in Arabic (RTL). */
  margin-inline-start: auto;
}

.user-name {
  color: var(--color-text-muted);
}

button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
}

/* The modal's buttons are written HERE (slot content), so these scoped styles reach them even though
   Teleport draws them inside #modals. */
button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-on-primary);
}

.app-main {
  max-inline-size: 1100px;
  margin-inline: auto;
  padding: 1.5rem;
}
</style>
