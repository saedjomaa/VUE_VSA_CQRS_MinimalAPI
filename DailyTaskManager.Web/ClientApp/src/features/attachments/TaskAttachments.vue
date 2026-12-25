<script setup lang="ts">
/** The "Attachments" tab of the task page: upload, download and delete files. Built like TaskComments.vue. */
import { computed, onActivated, ref, watch } from 'vue'
import { attachmentsApi, MAX_ATTACHMENT_BYTES, type AttachmentItem } from '@/api/attachments'
import type { Guid } from '@/api/types'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import BasePager from '@/components/BasePager.vue'
import DataTable from '@/components/DataTable.vue'
import type { DataTableColumn } from '@/components/dataTableColumn'
import BaseFileInput from '@/components/inputs/BaseFileInput.vue'
import { useApi } from '@/composables/useApi'
import { useToast } from '@/plugins/toast'
import { formatDateTime } from '@/utils/dates'
import { formatSize, saveFile } from '@/utils/files'

const PAGE_SIZE = 10

const props = defineProps<{ taskId: Guid }>()

const toast = useToast()

// ---------- The list ----------

const columns: DataTableColumn<AttachmentItem>[] = [
  { key: 'fileName', label: 'File' },
  { key: 'sizeBytes', label: 'Size' },
  { key: 'uploadedAtUtc', label: 'Uploaded' },
]

const page = ref(1)

const { data: list, error, isLoading, execute } = useApi(attachmentsApi.listByTask)

function showPage(newPage: number): void {
  page.value = newPage
  void execute(props.taskId, { page: newPage, pageSize: PAGE_SIZE })
}

onActivated(() => showPage(page.value))

// The last file of page 3 was deleted: go to the last page that has some.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    showPage(Math.ceil(result.totalCount / PAGE_SIZE))
  }
})

// ---------- Upload ----------

const file = ref<File | null>(null)
const progress = ref(0) // 0 to 1

const {
  error: uploadError,
  isLoading: isUploading,
  execute: upload,
  reset: resetUpload,
} = useApi(attachmentsApi.upload)

// Another file: the old error is not about this one.
watch(file, resetUpload)

// Checked here too, so the user doesn't send 200 MB only to hear "too large" from the server.
const isTooLarge = computed(() => file.value !== null && file.value.size > MAX_ATTACHMENT_BYTES)

const fileError = computed(() =>
  isTooLarge.value
    ? 'The file is too large (maximum 10 MB).'
    : (uploadError.value?.fieldError('sizeBytes') ?? uploadError.value?.fieldError('fileName')),
)

async function submit(): Promise<void> {
  if (!file.value || isTooLarge.value) return

  progress.value = 0
  if (await upload(props.taskId, file.value, (sent) => (progress.value = sent))) {
    file.value = null
    toast.success('File uploaded.')
    showPage(1) // newest first
  }
}

// ---------- Download ----------

// Not a plain <a href="/api/...">: a link can't send the "Authorization: Bearer" header, and the token must
// never be in a URL. So axios gets the bytes, and saveFile() gives them to the browser.
async function download(attachment: AttachmentItem): Promise<void> {
  try {
    saveFile(await attachmentsApi.download(attachment.id), attachment.fileName)
  } catch {
    toast.error(`“${attachment.fileName}” could not be downloaded.`)
  }
}

// ---------- Delete ----------

const isDeleteOpen = ref(false)
const attachmentToDelete = ref<AttachmentItem>()

const deletion = useApi(async (id: Guid) => {
  await attachmentsApi.remove(id)
  return true
})

function askDelete(attachment: AttachmentItem): void {
  deletion.reset() // no old error from an earlier try
  attachmentToDelete.value = attachment
  isDeleteOpen.value = true
}

async function confirmDelete(): Promise<void> {
  if (attachmentToDelete.value && (await deletion.execute(attachmentToDelete.value.id))) {
    isDeleteOpen.value = false
    toast.success('File deleted.')
    showPage(page.value)
  }
}
</script>

<template>
  <div>
    <form novalidate @submit.prevent="submit">
      <BaseAlert v-if="uploadError && !uploadError.isValidation">
        {{ uploadError.detail ?? uploadError.title }}
      </BaseAlert>

      <BaseFileInput
        v-model="file"
        label="New file"
        hint="At most 10 MB."
        :error="fileError"
        :disabled="isUploading"
      />

      <button type="submit" class="primary" :disabled="!file || isTooLarge || isUploading">
        Upload
      </button>

      <!-- <progress> is plain HTML: value out of max. -->
      <span v-if="isUploading" class="progress">
        <progress :value="progress" max="1" aria-label="Upload" />
        {{ Math.round(progress * 100) }}%
      </span>
    </form>

    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>
    <p v-if="isLoading && !list" class="muted">Loading…</p>

    <template v-if="list">
      <DataTable :columns="columns" :rows="list.items">
        <template #cell-fileName="{ row }">
          <span class="file-name">{{ row.fileName }}</span>
        </template>
        <template #cell-sizeBytes="{ row }">{{ formatSize(row.sizeBytes) }}</template>
        <template #cell-uploadedAtUtc="{ row }">
          <time :datetime="row.uploadedAtUtc">{{ formatDateTime(row.uploadedAtUtc) }}</time>
        </template>

        <template #actions="{ row }">
          <span class="row-actions">
            <button
              type="button"
              class="small"
              :aria-label="`Download ${row.fileName}`"
              @click="download(row)"
            >
              Download
            </button>
            <button
              type="button"
              class="small"
              :aria-label="`Delete ${row.fileName}`"
              @click="askDelete(row)"
            >
              Delete
            </button>
          </span>
        </template>

        <template #empty>No files yet.</template>
      </DataTable>

      <BasePager
        :page="page"
        :page-size="PAGE_SIZE"
        :total-count="list.totalCount"
        item-name="files"
        @change="showPage"
      />
    </template>

    <BaseModal v-model="isDeleteOpen" title="Delete file?">
      <BaseAlert v-if="deletion.error.value">
        {{ deletion.error.value.detail ?? deletion.error.value.title }}
      </BaseAlert>
      <p>“{{ attachmentToDelete?.fileName }}” will be deleted. This can't be undone.</p>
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
  </div>
</template>

<style scoped>
form {
  margin-block-end: 1.5rem;
}

.progress {
  margin-inline-start: 1rem;
}

progress {
  accent-color: var(--color-primary);
}

.file-name {
  overflow-wrap: anywhere;
}

.muted {
  color: var(--color-text-muted);
}

.row-actions {
  display: inline-flex;
  gap: 0.5rem;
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

button.primary {
  border-color: var(--color-primary);
  background: var(--color-primary);
  color: var(--color-on-primary);
}

button.danger {
  border-color: var(--color-danger);
  background: var(--color-danger);
  color: var(--color-on-primary);
}

button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
</style>
