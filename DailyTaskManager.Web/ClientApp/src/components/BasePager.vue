<script setup lang="ts">
/**
 * The line under a list: "Showing 11–20 of 23 projects." and the Previous / Next buttons.
 *
 *   <BasePager :page="2" :page-size="10" :total-count="23" item-name="projects" @change="goToPage" />
 *
 * It doesn't change the page itself: it emits "change" with the new page number and the parent decides
 * (on the Projects page: by changing ?page= in the URL). The buttons only show when there is more than one page.
 */
import { usePagination } from '@/composables/usePagination'

const props = withDefaults(
  defineProps<{
    page: number
    pageSize: number
    totalCount: number
    /** The plural word in "Showing 1–10 of 23 ___". */
    itemName?: string
  }>(),
  { itemName: 'items' },
)

const emit = defineEmits<{
  change: [page: number]
}>()

// Getters (() => props.page), not props.page: a getter is read again every time, so the numbers follow the props.
const { pageCount, hasPrevious, hasNext, firstItem, lastItem } = usePagination({
  page: () => props.page,
  pageSize: () => props.pageSize,
  totalCount: () => props.totalCount,
})
</script>

<template>
  <div class="pager">
    <p v-if="totalCount > 0" class="summary">
      Showing {{ firstItem }}–{{ lastItem }} of {{ totalCount }} {{ itemName }}.
    </p>

    <nav v-if="pageCount > 1" class="buttons" aria-label="Pages">
      <button type="button" :disabled="!hasPrevious" @click="emit('change', page - 1)">
        Previous
      </button>
      <span>Page {{ page }} of {{ pageCount }}</span>
      <button type="button" :disabled="!hasNext" @click="emit('change', page + 1)">Next</button>
    </nav>
  </div>
</template>

<style scoped>
.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block-start: 0.75rem;
  font-size: 0.9rem;
}

.summary {
  color: var(--color-text-muted);
}

.buttons {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
