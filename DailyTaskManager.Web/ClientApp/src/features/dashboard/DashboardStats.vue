<script setup lang="ts">
/**
 * All the numbers of the dashboard. Its setup has an "await", so it can only be used inside a <Suspense>
 * (see DashboardPage.vue).
 */
import { dashboardApi } from '@/api/dashboard'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseCard from '@/components/BaseCard.vue'
import { useApi } from '@/composables/useApi'
import { taskStatusLabels } from '@/features/tasks/taskStatus'
import { formatDateTime } from '@/utils/dates'
import BarList from './BarList.vue'

const { data: stats, error, execute } = useApi(dashboardApi.stats)

// Vue stops here until the answer arrives, and Suspense shows its fallback meanwhile. That is why there is no
// isLoading in this file. execute() never throws: after a failure "stats" is empty and "error" says why.
await execute()
</script>

<template>
  <!-- ONE root element with both cases in it: Suspense swaps the component as a whole. -->
  <div>
    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>

    <template v-if="stats">
      <!-- <dl>: pairs of "name: value". A <div> may group each pair. -->
      <dl class="numbers">
        <div>
          <dt>Overdue</dt>
          <dd>
            {{ stats.tasks.overdue }}
            <span v-if="stats.tasks.overdue > 0" class="warning" aria-hidden="true">⚠</span>
          </dd>
        </div>
        <div>
          <dt>Due today</dt>
          <dd>{{ stats.tasks.dueToday }}</dd>
        </div>
        <div>
          <dt>Due in the next 7 days</dt>
          <dd>{{ stats.tasks.dueNext7Days }}</dd>
        </div>
        <div>
          <dt>Done in the last 7 days</dt>
          <dd>{{ stats.tasks.completedLast7Days }}</dd>
        </div>
      </dl>

      <div class="charts">
        <BaseCard title="Tasks by status">
          <BarList
            :items="[
              { label: taskStatusLabels.Todo, value: stats.tasks.todo },
              { label: taskStatusLabels.InProgress, value: stats.tasks.inProgress },
              { label: taskStatusLabels.Done, value: stats.tasks.done },
            ]"
          />
        </BaseCard>

        <BaseCard title="Open tasks by priority">
          <BarList
            :items="[
              { label: 'High', value: stats.openTasksByPriority.high },
              { label: 'Medium', value: stats.openTasksByPriority.medium },
              { label: 'Low', value: stats.openTasksByPriority.low },
            ]"
          />
        </BaseCard>
      </div>

      <BaseCard title="Project progress">
        <p v-if="stats.projectProgress.length === 0" class="muted">No active projects yet.</p>
        <ul v-else>
          <li v-for="project in stats.projectProgress" :key="project.id">
            <RouterLink :to="{ name: 'project-details', params: { id: project.id } }">
              {{ project.name }}
            </RouterLink>
            <!-- max="0" is not allowed in HTML, so a project without tasks gets max 1 and an empty bar. -->
            <progress
              :value="project.doneTaskCount"
              :max="project.taskCount || 1"
              :aria-label="`Done tasks of ${project.name}`"
            />
            <span>{{ project.doneTaskCount }} of {{ project.taskCount }}</span>
          </li>
        </ul>
      </BaseCard>

      <p class="muted updated">
        Projects: {{ stats.projects.active }} active, {{ stats.projects.archived }} archived. The
        task numbers count active projects only. Counted
        <time :datetime="stats.generatedAtUtc">{{ formatDateTime(stats.generatedAtUtc) }}</time
        >.
      </p>
    </template>
  </div>
</template>

<style scoped>
/* auto-fit: as many equal columns as fit, so the cards wrap by themselves on a narrow screen. */
.numbers,
.charts {
  display: grid;
  gap: 1rem;
  margin-block-end: 1rem;
}

.numbers {
  grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
}

.charts {
  grid-template-columns: repeat(auto-fit, minmax(min(20rem, 100%), 1fr));
}

.numbers > div {
  padding: 1rem 1.25rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
}

dt,
.muted {
  color: var(--color-text-muted);
}

dt {
  font-size: 0.9rem;
}

dd {
  color: var(--color-heading);
  font-size: 2rem;
  font-weight: 600;
  line-height: 1.3;
}

.warning {
  color: var(--color-danger);
  font-size: 1.25rem;
}

ul {
  display: grid;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}

li {
  display: grid;
  grid-template-columns: minmax(6rem, 12rem) 1fr 4rem;
  align-items: center;
  gap: 1rem;
  overflow-wrap: anywhere;
}

li span {
  text-align: end;
}

progress {
  inline-size: 100%;
  accent-color: var(--color-primary);
}

.updated {
  margin-block-start: 1rem;
  font-size: 0.85rem;
}
</style>
