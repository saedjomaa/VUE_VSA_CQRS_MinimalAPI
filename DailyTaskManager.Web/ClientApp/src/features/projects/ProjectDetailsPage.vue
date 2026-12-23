<script setup lang="ts">
/**
 * The PARENT of the nested routes /projects/:id, /projects/:id/tasks and /projects/:id/settings.
 * It loads the project once, draws the header and the tabs, and shows the current tab in its own <RouterView />.
 */
import { computed, watch } from 'vue'
import { projectsApi } from '@/api/projects'
import BaseAlert from '@/components/BaseAlert.vue'
import { useApi } from '@/composables/useApi'

// The route has "props: true", so the router passes the :id part of the URL as this prop.
const props = defineProps<{ id: string }>()

const { data: project, error, isLoading, execute, reset } = useApi(projectsApi.get)

// From /projects/1 to /projects/2 Vue Router REUSES this component (only the id changes), so loading once in
// setup is not enough: we watch the id. reset() first, so the old project is not shown under the new address.
watch(
  () => props.id,
  (id) => {
    reset()
    void execute(id)
  },
  { immediate: true },
)

/** A tab changed the project (Settings): load it again. The old data stays on screen until the answer comes. */
function reload(): void {
  void execute(props.id)
}

// Used in the CSS below with v-bind(). Before the project is loaded: a normal border color.
const projectColor = computed(() => project.value?.color ?? 'var(--color-border)')
</script>

<template>
  <!-- 404: a wrong id, a deleted project, or somebody else's (the API never says which). -->
  <p v-if="error?.status === 404">
    This project was not found.
    <RouterLink :to="{ name: 'projects' }">Back to projects</RouterLink>
  </p>
  <BaseAlert v-else-if="error">{{ error.detail ?? error.title }}</BaseAlert>

  <p v-if="isLoading && !project" class="muted">Loading…</p>

  <template v-if="project">
    <header class="project-header">
      <h1>{{ project.name }}</h1>
      <span v-if="project.isArchived" class="badge">Archived</span>
    </header>

    <!-- Each tab is a normal link to a child route, so it has its own address. -->
    <nav class="tabs" aria-label="Project">
      <RouterLink :to="{ name: 'project-details', params: { id } }">Overview</RouterLink>
      <RouterLink :to="{ name: 'project-tasks', params: { id } }">Tasks</RouterLink>
      <RouterLink :to="{ name: 'project-settings', params: { id } }">Settings</RouterLink>
    </nav>

    <!-- The CHILD route is shown here. RouterView hands its attributes to the child, so every tab gets the
         project as a prop and doesn't load it again. :key: another project = a new tab, not a reused one. -->
    <RouterView :key="project.id" :project="project" @changed="reload" />
  </template>
</template>

<style scoped>
.project-header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding-inline-start: 0.75rem;
  /* v-bind() in CSS: a value from the script. Vue puts it in a CSS variable and updates it when it changes. */
  border-inline-start: 6px solid v-bind(projectColor);
}

h1 {
  color: var(--color-heading);
  font-size: 1.5rem;
}

.badge {
  padding: 0 0.4rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  color: var(--color-text-muted);
  font-size: 0.75rem;
}

.tabs {
  display: flex;
  gap: 1.5rem;
  margin-block: 1rem 1.5rem;
  border-block-end: 1px solid var(--color-border);
}

.tabs a {
  padding-block: 0.5rem;
  border-block-end: 3px solid transparent;
  color: var(--color-text-muted);
}

/* "exact": only the tab of exactly this address, so Overview is not also marked on /tasks. */
.tabs a.router-link-exact-active {
  border-block-end-color: v-bind(projectColor);
  color: var(--color-heading);
}

.muted {
  color: var(--color-text-muted);
}
</style>
