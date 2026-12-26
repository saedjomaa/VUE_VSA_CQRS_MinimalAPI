<script setup lang="ts">
/** The button that switches between the light and the dark theme. */
import { computed } from 'vue'
import { useTheme } from '@/composables/useTheme'

const { theme, toggleTheme } = useTheme()

// The button shows where a click will TAKE you, not where you are now.
const label = computed(() => `Switch to ${theme.value === 'dark' ? 'light' : 'dark'} theme`)
</script>

<template>
  <!-- An icon alone says nothing to a screen reader: aria-label is the button's name. title = the mouse tooltip. -->
  <button type="button" :aria-label="label" :title="label" @click="toggleTheme">
    {{ theme === 'dark' ? '☀️' : '🌙' }}
  </button>
</template>
