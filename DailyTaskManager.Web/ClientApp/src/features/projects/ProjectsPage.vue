<script setup lang="ts">
import { projectsApi, type ProjectListItem } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'

// The first page of projects, loaded as soon as the page opens. (Search, sort and paging come in phase 40b.)
const { data: page, error, isLoading } = useApi(projectsApi.list, { immediate: true })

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

  <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

  <p v-if="isLoading && !page" class="muted">Loading…</p>

  <template v-if="page">
    <!-- rows is a ProjectListItem[], so inside every slot below `row` is a ProjectListItem. -->
    <DataTable :columns="columns" :rows="page.items">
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
        <span v-if="row.description">{{ row.description }}</span>
        <span v-else class="muted">—</span>
      </template>

      <template #cell-createdAtUtc="{ row }">
        <!-- <time datetime>: the exact moment for machines, the short date for people. -->
        <time :datetime="row.createdAtUtc">{{ formatDate(row.createdAtUtc) }}</time>
      </template>

      <!-- No "cell-taskCount" slot: the table shows the number as it is (the slot's fallback). -->

      <template #empty>No projects yet.</template>
    </DataTable>

    <p class="muted summary">
      Showing {{ page.items.length }} of {{ page.totalCount }} projects.
    </p>
  </template>
</template>

<style scoped>
.title {
  margin-block-end: 1rem;
  color: var(--color-heading);
  font-size: 1.5rem;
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

.summary {
  margin-block-start: 0.75rem;
  font-size: 0.9rem;
}
</style>
