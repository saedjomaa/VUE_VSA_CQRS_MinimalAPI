<script setup lang="ts">
/** /admin/users — every account, and a button to unlock one after too many wrong passwords. Admins only. */
import { adminApi, type UserListItem } from '@/api/admin'
import type { Guid } from '@/api/types'
import BaseAlert from '@/components/BaseAlert.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import { useApi } from '@/composables/useApi'
import { useToast } from '@/plugins/toast'
import { formatDate, formatDateTime } from '@/utils/dates'

const toast = useToast()

const columns: DataTableColumn<UserListItem>[] = [
  { key: 'fullName', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'roles', label: 'Roles' },
  { key: 'createdAtUtc', label: 'Registered' },
  { key: 'isLockedOut', label: 'Status' },
]

const {
  data: users,
  error,
  isLoading,
  execute: loadUsers,
} = useApi(adminApi.listUsers, { immediate: true })

// ---------- Unlock ----------

// The API answers 204 (nothing), so we return true: execute() gives undefined only when it failed.
const {
  error: unlockError,
  isLoading: isUnlocking,
  execute: unlock,
} = useApi(async (id: Guid) => {
  await adminApi.unlock(id)
  return true
})

// No "are you sure?": unlocking destroys nothing.
async function unlockUser(user: UserListItem): Promise<void> {
  if (await unlock(user.id)) {
    toast.success(`${user.fullName} can log in again.`)
    void loadUsers()
  }
}
</script>

<template>
  <h1>Users</h1>

  <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>
  <BaseAlert v-if="unlockError">{{ unlockError.detail ?? unlockError.title }}</BaseAlert>
  <p v-if="isLoading && !users" class="muted">Loading…</p>

  <DataTable v-if="users" :columns="columns" :rows="users">
    <template #cell-roles="{ row }">
      <!-- roles is an array; join = string.Join(", ", roles) in C#. A normal user has no role. -->
      <span v-if="row.roles.length > 0">{{ row.roles.join(', ') }}</span>
      <span v-else class="muted">—</span>
    </template>

    <template #cell-createdAtUtc="{ row }">
      <time :datetime="row.createdAtUtc">{{ formatDate(row.createdAtUtc) }}</time>
    </template>

    <template #cell-isLockedOut="{ row }">
      <span v-if="row.lockoutEndUtc" class="locked">
        Locked until {{ formatDateTime(row.lockoutEndUtc) }}
      </span>
      <span v-else>Active</span>
    </template>

    <template #actions="{ row }">
      <button
        v-if="row.isLockedOut"
        type="button"
        :aria-label="`Unlock ${row.fullName}`"
        :disabled="isUnlocking"
        @click="unlockUser(row)"
      >
        Unlock
      </button>
    </template>
  </DataTable>
</template>

<style scoped>
h1 {
  margin-block-end: 1rem;
  color: var(--color-heading);
  font-size: 1.5rem;
}

.muted {
  color: var(--color-text-muted);
}

.locked {
  color: var(--color-danger);
}

button {
  padding: 0.1rem 0.6rem;
  border: 1px solid var(--color-border-hover);
  border-radius: var(--radius);
  background: transparent;
  color: var(--color-text);
  font: inherit;
  font-size: 0.85rem;
  cursor: pointer;
}

button:disabled {
  opacity: 0.6;
  cursor: wait;
}
</style>
