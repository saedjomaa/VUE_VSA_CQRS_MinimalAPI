<script setup lang="ts">
/** /tags — the user's tags: add one, see on how many tasks each is, delete one. */
import { ref } from 'vue'
import { tagsApi, type TagListItem } from '@/api/tags'
import type { Guid } from '@/api/types'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseCard from '@/components/BaseCard.vue'
import BaseModal from '@/components/BaseModal.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import { useToast } from '@/plugins/toast'
import TagChips from './TagChips.vue'
import TagForm from './TagForm.vue'

const toast = useToast()

const columns: DataTableColumn<TagListItem>[] = [
  { key: 'name', label: 'Tag' },
  { key: 'taskCount', label: 'Tasks', align: 'end' },
]

const {
  data: tags,
  error,
  isLoading,
  execute: loadTags,
} = useApi(tagsApi.list, { immediate: true })

function onChanged(message: string): void {
  toast.success(message)
  void loadTags()
}

// ---------- Delete ----------

const isDeleteOpen = ref(false)
const tagToDelete = ref<TagListItem>()

const deletion = useApi(async (id: Guid) => {
  await tagsApi.remove(id)
  return true
})

function askDelete(tag: TagListItem): void {
  deletion.reset() // no old error from an earlier try
  tagToDelete.value = tag
  isDeleteOpen.value = true
}

async function confirmDelete(): Promise<void> {
  if (tagToDelete.value && (await deletion.execute(tagToDelete.value.id))) {
    isDeleteOpen.value = false
    onChanged('Tag deleted.')
  }
}
</script>

<template>
  <h1>Tags</h1>

  <BaseCard title="New tag">
    <TagForm @saved="onChanged('Tag added.')" />
  </BaseCard>

  <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>
  <p v-if="isLoading && !tags" class="muted">Loading…</p>

  <DataTable v-if="tags" class="list" :columns="columns" :rows="tags">
    <!-- TagChips takes a list, so one tag is a list with one item. -->
    <template #cell-name="{ row }"><TagChips :tags="[row]" /></template>

    <template #actions="{ row }">
      <button
        type="button"
        class="small"
        :aria-label="`Delete ${row.name}`"
        @click="askDelete(row)"
      >
        Delete
      </button>
    </template>

    <template #empty>No tags yet.</template>
  </DataTable>

  <BaseModal v-model="isDeleteOpen" title="Delete tag?">
    <BaseAlert v-if="deletion.error.value">
      {{ deletion.error.value.detail ?? deletion.error.value.title }}
    </BaseAlert>
    <p>
      “{{ tagToDelete?.name }}” will be removed from {{ tagToDelete?.taskCount }} task(s). The tasks
      stay. This can't be undone.
    </p>
    <template #footer>
      <button type="button" @click="isDeleteOpen = false">Cancel</button>
      <button
        type="button"
        class="danger"
        :disabled="deletion.isLoading.value"
        @click="confirmDelete"
      >
        Delete
      </button>
    </template>
  </BaseModal>
</template>

<style scoped>
h1 {
  margin-block-end: 1rem;
  color: var(--color-heading);
  font-size: 1.5rem;
}

.list {
  margin-block-start: 1.5rem;
}

.muted {
  color: var(--color-text-muted);
}

button {
  padding: 0.4rem 1rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  cursor: pointer;
}

button.small {
  padding: 0.1rem 0.6rem;
  font-size: 0.85rem;
}

button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-on-primary);
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
