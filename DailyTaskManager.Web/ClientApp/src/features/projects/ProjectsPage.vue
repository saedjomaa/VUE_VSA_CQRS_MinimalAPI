<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { projectsApi, type ProjectListItem, type ProjectSort } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/BaseInput.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import { useDebounce } from '@/composables/useDebounce'
import { usePagination } from '@/composables/usePagination'
import {
  parseProjectFilters,
  projectSorts,
  toProjectQuery,
  type ProjectFilters,
} from './projectFilters'

const PAGE_SIZE = 10

const route = useRoute()
const router = useRouter()

// ---------- The filters live in the URL ----------

// The URL is the ONE place the filters are kept. This computed reads them from ?search=...&page=...,
// so Back/Forward, a reload or a shared link all give the same list.
const filters = computed(() => parseProjectFilters(route.query))

/** Change some filters = go to the same page with a new query string. */
function updateFilters(changes: Partial<ProjectFilters>, options: { replace?: boolean } = {}): void {
  const query = toProjectQuery({ ...filters.value, ...changes })
  // push: a new history entry (Back returns to the previous list); replace: overwrite the current one.
  void (options.replace ? router.replace({ query }) : router.push({ query }))
}

// A WRITABLE computed: get reads the URL, set writes it. So v-model works on a value kept in the URL.
const sort = computed({
  get: () => filters.value.sort,
  set: (value: ProjectSort) => updateFilters({ sort: value, page: 1 }),
})

const includeArchived = computed({
  get: () => filters.value.includeArchived,
  set: (value: boolean) => updateFilters({ includeArchived: value, page: 1 }),
})

const sortLabels: Record<ProjectSort, string> = {
  '-createdAt': 'Newest first',
  createdAt: 'Oldest first',
  name: 'Name (A–Z)',
  '-name': 'Name (Z–A)',
}

// ---------- Search: the box changes on every key, the URL only after a pause ----------

const searchText = ref(filters.value.search)
const debouncedSearch = useDebounce(searchText, 300)

// 300 ms after the last key press: put the search in the URL (and go back to page 1).
watch(debouncedSearch, (value) => {
  const search = value.trim()
  if (search !== filters.value.search) {
    updateFilters({ search, page: 1 })
  }
})

// The URL changed without typing (Back button, a link): show its search in the box.
watch(
  () => filters.value.search,
  (search) => {
    if (search !== searchText.value.trim()) {
      searchText.value = search
    }
  },
)

// ---------- Loading the list ----------

// "data: list": useApi returns { data, ... }; we name it "list" (one page of the project list).
const { data: list, error, isLoading, execute } = useApi(projectsApi.list)

// Every time the filters in the URL change (and once at the start), ask the API for that page.
watch(
  filters,
  (current) => {
    // Leaving for another page also changes the URL: don't load the list for a page that is closing.
    if (route.name !== 'projects') return

    void execute({
      search: current.search || undefined,
      sort: current.sort,
      includeArchived: current.includeArchived,
      page: current.page,
      pageSize: PAGE_SIZE,
    })
  },
  { immediate: true },
)

const { pageCount, hasPrevious, hasNext, firstItem, lastItem } = usePagination({
  page: () => filters.value.page,
  pageSize: PAGE_SIZE,
  totalCount: () => list.value?.totalCount ?? 0,
})

// ?page=9 but there are only 3 pages (an old link, or the last item was deleted): go to the last page.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    updateFilters({ page: pageCount.value }, { replace: true })
  }
})

// ---------- The table ----------

// "key" can only be a property of ProjectListItem: a typo like 'nmae' is a TypeScript error.
const columns: DataTableColumn<ProjectListItem>[] = [
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'taskCount', label: 'Tasks', align: 'end' },
  { key: 'createdAtUtc', label: 'Created' },
]

/** "2026-12-09T00:15:36Z" → "Dec 9, 2026", in the user's time zone. */
function formatDate(value: string): string {
  return new Date(value).toLocaleDateString('en', { dateStyle: 'medium' })
}
</script>

<template>
  <h1 class="title">Projects</h1>

  <div class="filters">
    <BaseInput v-model="searchText" label="Search" type="search" class="search" />

    <label class="field">
      <span class="field-label">Sort</span>
      <select v-model="sort">
        <option v-for="option in projectSorts" :key="option" :value="option">
          {{ sortLabels[option] }}
        </option>
      </select>
    </label>

    <label class="checkbox">
      <input v-model="includeArchived" type="checkbox" />
      Show archived
    </label>
  </div>

  <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

  <p v-if="isLoading && !list" class="muted">Loading…</p>

  <!-- While a new page loads, the old one stays visible but faded (aria-busy tells screen readers). -->
  <div v-if="list" class="results" :class="{ loading: isLoading }" :aria-busy="isLoading">
    <!-- rows is a ProjectListItem[], so inside every slot below `row` is a ProjectListItem. -->
    <DataTable :columns="columns" :rows="list.items">
      <!-- The "name" cell: a link to the project, with a dot in its color. -->
      <template #cell-name="{ row }">
        <span class="name">
          <!-- The project's own color is DATA (chosen by the user), not a theme color, so it is set inline. -->
          <span class="color-dot" :style="{ backgroundColor: row.color }" aria-hidden="true"></span>
          <RouterLink :to="{ name: 'project-details', params: { id: row.id } }">{{ row.name }}</RouterLink>
          <span v-if="row.isArchived" class="badge">Archived</span>
        </span>
      </template>

      <template #cell-description="{ row }">
        <!--Same as in .net -> var cells = projects.Select(row => row.Description ?? "—"); -->
        <span v-if="row.description">{{ row.description }}</span>
        <span v-else class="muted">—</span>
      </template>

      <template #cell-createdAtUtc="{ row }">
        <!-- <time datetime>: the exact moment for machines, the short date for people. -->
        <time :datetime="row.createdAtUtc">{{ formatDate(row.createdAtUtc) }}</time>
      </template>

      <!-- No "cell-taskCount" slot: the table shows the number as it is (the slot's fallback). -->

      <template #empty>
        <template v-if="filters.search">No projects match “{{ filters.search }}”.</template>
        <template v-else>No projects yet.</template>
      </template>
    </DataTable>

    <div class="pager">
      <p v-if="list.totalCount > 0" class="muted">
        Showing {{ firstItem }}–{{ lastItem }} of {{ list.totalCount }} projects.
      </p>

      <nav v-if="pageCount > 1" class="pager-buttons" aria-label="Pages">
        <button type="button" :disabled="!hasPrevious" @click="updateFilters({ page: filters.page - 1 })">
          Previous
        </button>
        <span>Page {{ filters.page }} of {{ pageCount }}</span>
        <button type="button" :disabled="!hasNext" @click="updateFilters({ page: filters.page + 1 })">
          Next
        </button>
      </nav>
    </div>
  </div>
</template>

<style scoped>
.title {
  margin-block-end: 1rem;
  color: var(--color-heading);
  font-size: 1.5rem;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  gap: 1rem;
  margin-block-end: 1rem;
}

.search {
  flex: 1 1 240px;
  margin-block-end: 0; /* BaseInput's own bottom margin; the row's gap spaces the fields here */
}

.field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.field-label {
  color: var(--color-heading);
  font-size: 0.9rem;
}

select {
  padding: 0.5rem 0.75rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: var(--color-background);
  color: var(--color-text);
  font: inherit;
}

.checkbox {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  padding-block: 0.5rem;
  cursor: pointer;
}

.results {
  transition: opacity 0.2s;
}

.results.loading {
  opacity: 0.6;
}

.name {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}

.color-dot {
  inline-size: 0.75rem;
  block-size: 0.75rem;
  flex-shrink: 0;
  border-radius: 50%;
}

.badge {
  padding: 0 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  color: var(--color-text-muted);
  font-size: 0.75rem;
}

.muted {
  color: var(--color-text-muted);
}

.pager {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block-start: 0.75rem;
  font-size: 0.9rem;
}

.pager-buttons {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

.pager-buttons button {
  padding: 0.25rem 0.75rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

.pager-buttons button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
