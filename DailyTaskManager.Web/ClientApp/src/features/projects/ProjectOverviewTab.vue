<script setup lang="ts">
/** /projects/:id — the default tab. Only shows the project its parent (ProjectDetailsPage) loaded. */
import type { ProjectDetails } from '@/api/projects'
import BaseCard from '@/components/BaseCard.vue'
import { formatDate } from '@/utils/dates'

defineProps<{ project: ProjectDetails }>()
</script>

<template>
  <BaseCard title="About this project">
    <!-- <dl>: a list of "term: value" pairs. -->
    <dl>
      <dt>Description</dt>
      <dd class="description">{{ project.description ?? '—' }}</dd>

      <dt>Created</dt>
      <dd>
        <time :datetime="project.createdAtUtc">{{ formatDate(project.createdAtUtc) }}</time>
      </dd>

      <dt>Progress</dt>
      <dd v-if="project.taskCount > 0">
        <progress :value="project.doneTaskCount" :max="project.taskCount" aria-label="Done tasks" />
        {{ project.doneTaskCount }} of {{ project.taskCount }} tasks done
      </dd>
      <dd v-else>No tasks yet.</dd>
    </dl>
  </BaseCard>
</template>

<style scoped>
dl {
  display: grid;
  grid-template-columns: max-content 1fr;
  gap: 0.75rem 1.5rem;
}

dt {
  color: var(--color-text-muted);
}

.description {
  white-space: pre-line; /* keep the line breaks the user typed */
}

progress {
  margin-inline-end: 0.5rem;
  accent-color: var(--color-success);
}
</style>
