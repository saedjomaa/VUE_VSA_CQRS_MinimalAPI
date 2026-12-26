<script setup lang="ts">
/**
 * A small bar chart in plain HTML and CSS. Each bar shows the item's share of the total:
 *
 *   <BarList :items="[{ label: 'High', value: 3 }, { label: 'Low', value: 1 }]" />
 */
import { computed } from 'vue'

const props = defineProps<{
  items: { label: string; value: number }[]
}>()

// reduce = Sum in LINQ.
const total = computed(() => props.items.reduce((sum, item) => sum + item.value, 0))

function share(value: number): string {
  return total.value === 0 ? '0%' : `${(value / total.value) * 100}%`
}
</script>

<template>
  <ul>
    <li v-for="item in items" :key="item.label">
      <span>{{ item.label }}</span>
      <!-- The number is written next to the bar, so a screen reader doesn't need the bar itself. -->
      <span class="track" aria-hidden="true">
        <span class="bar" :style="{ inlineSize: share(item.value) }"></span>
      </span>
      <span class="value">{{ item.value }}</span>
    </li>
  </ul>
</template>

<style scoped>
ul {
  display: grid;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: 6rem 1fr 2.5rem;
  align-items: center;
  gap: 1rem;
}

.track {
  border-radius: 4px;
  background: var(--color-background-mute);
}

.bar {
  display: block;
  block-size: 0.75rem;
  border-start-end-radius: 4px;
  border-end-end-radius: 4px;
  background: var(--color-primary);
}

.value {
  text-align: end;
}
</style>
