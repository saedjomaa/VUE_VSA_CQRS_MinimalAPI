<script setup lang="ts">
/**
 * A safety net around a part of the page. When something inside it breaks because of a BUG, it shows a friendly
 * message in its place; everything outside (the header, the menu) keeps working:
 *
 *   <ErrorBoundary><RouterView /></ErrorBoundary>
 *
 * Not for expected API errors (404, a wrong field...): useApi() catches those and the page shows a BaseAlert.
 */
import { onErrorCaptured, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

const hasFailed = ref(false)

// Lifecycle hook: Vue calls it when ANY component inside this one throws: in its setup, its template, a watcher, a
// lifecycle hook or an event handler. Like a "catch" around a part of the screen.
onErrorCaptured((error) => {
  hasFailed.value = true
  // The user gets a friendly text, the developer gets the real error.
  console.error(error)
  // false = "handled": don't pass the error on to the components above.
  return false
})

/** Draws the slot again. Its components are created from the start, so they also load their data again. */
function retry(): void {
  hasFailed.value = false
}

// Another page was opened (with the menu, the Back button...): the old error has nothing to do with it.
const route = useRoute()
watch(() => route.fullPath, retry)
</script>

<template>
  <section v-if="hasFailed" class="failed" role="alert">
    <h1>Something went wrong</h1>
    <p>This page could not be shown. Your saved data is safe.</p>
    <button type="button" @click="retry">Try again</button>
  </section>

  <slot v-else />
</template>

<style scoped>
.failed {
  padding-block: 4rem;
  text-align: center;
}

h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
}

p {
  margin-block-end: 1rem;
  color: var(--color-text-muted);
}

button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  cursor: pointer;
}
</style>
