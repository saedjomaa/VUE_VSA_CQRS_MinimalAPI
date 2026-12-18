<script setup lang="ts">
/**
 * A box with a border, a background and three places for content (slots):
 *
 *   <BaseCard title="Projects">                     → the title is shown in an <h2>
 *     ...content...                                  → default slot
 *     <template #footer>...buttons...</template>     → footer slot (optional)
 *   </BaseCard>
 *
 * Need a different heading (an <h1>, an icon, a button next to it)? Fill the "header" slot: it REPLACES the
 * default <h2>title</h2>.
 */
defineProps<{
  title?: string
}>()
</script>

<template>
  <section class="card">
    <header v-if="$slots.header || title" class="card-header">
      <!-- Fallback content: shown only when the parent did NOT fill the "header" slot. -->
      <slot name="header">
        <h2>{{ title }}</h2>
      </slot>
    </header>

    <slot />

    <footer v-if="$slots.footer" class="card-footer">
      <slot name="footer" />
    </footer>
  </section>
</template>

<style scoped>
.card {
  padding: 1.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  box-shadow: var(--shadow);
}

.card-header {
  margin-block-end: 1rem;
}

.card-header h2 {
  color: var(--color-heading);
  font-size: 1.25rem;
}

.card-footer {
  margin-block-start: 1.5rem;
}
</style>
