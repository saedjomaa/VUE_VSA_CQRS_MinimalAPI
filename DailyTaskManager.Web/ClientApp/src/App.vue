<script setup lang="ts">
import { watch } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
const { user, isAuthenticated, isAdmin } = storeToRefs(auth)
const route = useRoute()
const router = useRouter()

async function logout(): Promise<void> {
  await auth.logout()
  await router.push({ name: 'login' })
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
      <template v-if="isAuthenticated">
        <span class="user-name">{{ user?.fullName }}</span>
        <button type="button" @click="logout">Log out</button>
      </template>
      <template v-else>
        <RouterLink :to="{ name: 'login' }">Log in</RouterLink>
        <RouterLink :to="{ name: 'register' }">Register</RouterLink>
      </template>
    </div>
  </header>

  <main class="app-main">
    <!-- The page of the current address is shown here. -->
    <RouterView />
  </main>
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

.app-main {
  max-inline-size: 1100px;
  margin-inline: auto;
  padding: 1.5rem;
}
</style>
