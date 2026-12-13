<script setup lang="ts">
import { storeToRefs } from 'pinia'
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { useAuthStore } from '@/stores/auth'

const { user } = storeToRefs(useAuthStore())
</script>

<template>
  <PagePlaceholder title="Dashboard" :phase="46">
    <p>Welcome, {{ user?.fullName }}.</p>
  </PagePlaceholder>
</template>
