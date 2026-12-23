<script setup lang="ts">
/**
 * A project's tasks as a Kanban board: one column per status. Same props and events as TaskListView.
 * (Moving a card to another column comes in phase 43.)
 */
import type { Guid } from '@/api/types'
import type { TaskListItem } from '@/api/tasks'
import TaskKanbanColumn from './TaskKanbanColumn.vue'
import { taskStatuses } from './taskStatus'

defineProps<{
  projectId: Guid
  /** Goes up by 1 after every create, edit or delete: time to load again. */
  version: number
}>()

const emit = defineEmits<{ edit: [task: TaskListItem]; delete: [task: TaskListItem] }>()
</script>

<template>
  <div class="board">
    <!-- Events don't travel up by themselves through several components: the board passes them on. -->
    <TaskKanbanColumn
      v-for="status in taskStatuses"
      :key="status"
      :project-id="projectId"
      :status="status"
      :version="version"
      @edit="emit('edit', $event)"
      @delete="emit('delete', $event)"
    />
  </div>
</template>

<style scoped>
/* Three equal columns; on a narrow screen the board scrolls sideways instead of squeezing them. */
.board {
  display: grid;
  grid-template-columns: repeat(3, minmax(240px, 1fr));
  align-items: start;
  gap: 1rem;
  overflow-x: auto;
}
</style>
