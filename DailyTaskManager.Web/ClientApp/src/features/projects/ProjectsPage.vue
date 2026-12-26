<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Guid } from '@/api/types'
import { projectsApi, type ProjectListItem, type ProjectSort } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseInput from '@/components/inputs/BaseInput.vue'
import BaseModal from '@/components/BaseModal.vue'
import BasePager from '@/components/BasePager.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import { formatDate } from '@/utils/dates'
import { useToast } from '@/plugins/toast'
import ProjectForm from './ProjectForm.vue'
import { projectSorts } from './projectFilters'
import { useProjectFilters } from './useProjectFilters'

const PAGE_SIZE = 10

const route = useRoute()
const router = useRouter()
const toast = useToast()

// ---------- The filters (kept in the URL: see useProjectFilters.ts) ----------

const { filters, updateFilters, sort, includeArchived, searchText } = useProjectFilters()

const sortLabels: Record<ProjectSort, string> = {
  '-createdAt': 'Newest first',
  createdAt: 'Oldest first',
  name: 'Name (A–Z)',
  '-name': 'Name (Z–A)',
}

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

// ?page=9 but there are only 3 pages (an old link, or the last item was deleted): go to the last page.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    updateFilters({ page: Math.ceil(result.totalCount / PAGE_SIZE) }, { replace: true })
  }
})

// ---------- New project ----------

const isCreateOpen = ref(false)

function onCreated(id: Guid): void {
  isCreateOpen.value = false
  toast.success('Project created.')
  // Open the new project's tasks: adding the first task is the usual next step.
  void router.push({ name: 'project-tasks', params: { id } })
}

// ---------- The table ----------

// "key" can only be a property of ProjectListItem: a typo like 'nmae' is a TypeScript error.
const columns: DataTableColumn<ProjectListItem>[] = [
  { key: 'name', label: 'Name' },
  { key: 'description', label: 'Description' },
  { key: 'taskCount', label: 'Tasks', align: 'end' },
  { key: 'createdAtUtc', label: 'Created' },
]
</script>

<template>
  <header class="page-header">
    <h1>Projects</h1>
    <button type="button" @click="isCreateOpen = true">New project</button>
  </header>

  <!-- The modal draws its content only while it is open, so the form starts empty every time. -->
  <BaseModal v-model="isCreateOpen" title="New project">
    <ProjectForm @saved="onCreated" />
  </BaseModal>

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
          <RouterLink :to="{ name: 'project-details', params: { id: row.id } }">{{
            row.name
          }}</RouterLink>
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

    <!-- BasePager only says "go to page N" (@change); we decide how: by changing ?page= in the URL. -->
    <BasePager
      :page="filters.page"
      :page-size="PAGE_SIZE"
      :total-count="list.totalCount"
      item-name="projects"
      @change="updateFilters({ page: $event })"
    />
  </div>
</template>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  margin-block-end: 1rem;
}

.page-header h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
}

.page-header button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-primary);
  border-radius: var(--radius);
  background: var(--color-primary);
  color: var(--color-on-primary);
  font: inherit;
  cursor: pointer;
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
</style>
