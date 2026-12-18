<script setup lang="ts">
import BaseCard from '@/components/BaseCard.vue'

// The frame shared by the login and register pages: a narrow, centered BaseCard with an <h1> title.
// The page fills two "slots": the default one (the form) and the named one "footer" (a link under the card).
defineProps<{ title: string }>()
</script>

<template>
  <div class="auth-card">
    <BaseCard>
      <!-- BaseCard's default heading is an <h2>; the page's main title must be an <h1>, so we fill its
           "header" slot with our own. -->
      <template #header>
        <h1>{{ title }}</h1>
      </template>

      <!-- Passing the slots on: what the PAGE put in AuthCard goes into BaseCard's slots. -->
      <slot />

      <template v-if="$slots.footer" #footer>
        <div class="footer">
          <slot name="footer" />
        </div>
      </template>
    </BaseCard>
  </div>
</template>

<style scoped>
.auth-card {
  max-inline-size: 400px;
  margin-block: 3rem;
  margin-inline: auto;
}

h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
}

.footer {
  color: var(--color-text-muted);
  font-size: 0.9rem;
  text-align: center;
}

/* :deep() reaches into what the PAGE put in the slots (scoped CSS otherwise stops at this component). */
:deep(.submit) {
  inline-size: 100%;
  padding: 0.6rem;
  border: 0;
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  cursor: pointer;
}

:deep(.submit:hover:not(:disabled)) {
  background: var(--color-primary-hover);
}

:deep(.submit:disabled) {
  opacity: 0.6;
  cursor: wait;
}
</style>
