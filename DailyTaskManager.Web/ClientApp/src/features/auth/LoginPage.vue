<script setup lang="ts">
// Placeholder until phase 35: the temporary ApiCheck form logs in, then we go where the user wanted to go.
import { watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { storeToRefs } from 'pinia'
import ApiCheck from '@/components/ApiCheck.vue'
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { useAuthStore } from '@/stores/auth'
import { safeRedirect } from '@/router/redirect'

const route = useRoute()
const router = useRouter()
const { isAuthenticated } = storeToRefs(useAuthStore())

// As soon as the login succeeds: back to the page the guard sent us away from (?redirect=/projects),
// or to the dashboard.
watch(isAuthenticated, (loggedIn) => {
  if (loggedIn) {
    void router.replace(safeRedirect(route.query.redirect))
  }
})
</script>

<template>
  <PagePlaceholder title="Log in" :phase="35">
    <ApiCheck />
  </PagePlaceholder>
</template>
