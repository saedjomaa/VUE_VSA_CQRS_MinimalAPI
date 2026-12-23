<!--
  A table for any list. The page gives the columns and the rows; each cell shows row[column.key] as text,
  unless the page fills that cell's slot:

    <DataTable :columns="columns" :rows="projects">
      <template #cell-name="{ row }">
        <RouterLink :to="...">{{ row.name }}</RouterLink>
      </template>
    </DataTable>

  generic="T ...": the component is GENERIC, like List<T> in C#. T is "the type of one row", and Vue works it out
  from the rows the page passes: rows = ProjectListItem[] → T = ProjectListItem, so `row` in a slot is a
  ProjectListItem (autocomplete, type checks).
  "extends { id: string | number }": every row must have an id, used as its :key.
-->
<script setup lang="ts" generic="T extends { id: string | number }">
import type { DataTableColumn } from './dataTableColumn'

defineProps<{
  columns: DataTableColumn<T>[]
  rows: T[]
}>()

// defineSlots: the slots this component has, and what each one GIVES to the page (its "slot props").
// `cell-${string}` = every slot whose name starts with "cell-" (cell-name, cell-taskCount, ...): each one gets
// the row of its cell. "empty" (shown when there are no rows) gets nothing.
// "actions": buttons for a row (Edit, Delete). It adds one more column, only when the page fills it.
defineSlots<{
  [name: `cell-${string}`]: (props: { row: T }) => unknown
  actions?: (props: { row: T }) => unknown
  empty?: () => unknown
}>()
</script>

<template>
  <!-- The wrapper scrolls sideways on a narrow screen instead of squeezing the columns. -->
  <div class="table-wrap">
    <table class="data-table">
      <thead>
        <tr>
          <th v-for="column in columns" :key="column.key" scope="col" :class="column.align">
            {{ column.label }}
          </th>
          <th v-if="$slots.actions" scope="col" class="end">Actions</th>
        </tr>
      </thead>

      <tbody>
        <tr v-for="row in rows" :key="row.id">
          <td v-for="column in columns" :key="column.key" :class="column.align">
            <!-- A SCOPED slot: the table GIVES the row to the page (:row="row"); the page receives it with
                 #cell-name="{ row }". Not filled → the fallback inside: the value as plain text. -->
            <slot :name="`cell-${column.key}`" :row="row">{{ row[column.key] }}</slot>
          </td>
          <td v-if="$slots.actions" class="end">
            <slot name="actions" :row="row" />
          </td>
        </tr>

        <tr v-if="rows.length === 0">
          <td :colspan="columns.length + ($slots.actions ? 1 : 0)" class="empty">
            <slot name="empty">No items.</slot>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.table-wrap {
  overflow-x: auto;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
}

.data-table {
  inline-size: 100%;
  border-collapse: collapse;
}

th,
td {
  padding: 0.6rem 1rem;
  text-align: start;
  vertical-align: top;
}

th {
  border-block-end: 1px solid var(--color-border);
  color: var(--color-text-muted);
  font-size: 0.85rem;
  font-weight: 600;
}

tbody tr + tr td {
  border-block-start: 1px solid var(--color-border);
}

tbody tr:hover td {
  background: var(--color-background-mute);
}

.end {
  text-align: end;
}

.empty {
  padding: 2rem 1rem;
  color: var(--color-text-muted);
  text-align: center;
}
</style>
