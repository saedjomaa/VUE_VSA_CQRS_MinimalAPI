<script setup lang="ts">
/** The "Comments" tab of the task page: read, add and delete the task's comments. It loads them itself. */
import { computed, onActivated, ref, watch } from 'vue'
import { commentsApi, type CommentItem } from '@/api/comments'
import type { Guid } from '@/api/types'
import BaseAlert from '@/components/BaseAlert.vue'
import BaseModal from '@/components/BaseModal.vue'
import BasePager from '@/components/BasePager.vue'
import BaseTextarea from '@/components/inputs/BaseTextarea.vue'
import { useApi } from '@/composables/useApi'
import { useToast } from '@/plugins/toast'
import { formatDateTime } from '@/utils/dates'

const PAGE_SIZE = 10

const props = defineProps<{ taskId: Guid }>()

const emit = defineEmits<{
  /** true = a comment is written but not sent. Same event as TaskForm. */
  unsavedChange: [hasUnsaved: boolean]
}>()

const toast = useToast()

// ---------- The list ----------

// A normal ref and not the URL: KeepAlive keeps this component in memory, so it remembers its page.
const page = ref(1)

const { data: list, error, isLoading, execute } = useApi(commentsApi.listByTask)

function showPage(newPage: number): void {
  page.value = newPage
  void execute(props.taskId, { page: newPage, pageSize: PAGE_SIZE })
}

// onMounted runs only ONCE for a component inside KeepAlive. onActivated runs EVERY time the tab is shown (the
// first time too), so the comments are loaded again whenever the user comes back.
onActivated(() => showPage(page.value))

// The last comment of page 3 was deleted: page 3 is empty now, so go to the last page that has some.
watch(list, (result) => {
  if (result && result.items.length === 0 && result.totalCount > 0) {
    showPage(Math.ceil(result.totalCount / PAGE_SIZE))
  }
})

// ---------- Add ----------

const text = ref('')
const { error: addError, isLoading: isAdding, execute: add } = useApi(commentsApi.add)

const hasUnsaved = computed(() => text.value.trim() !== '')
watch(hasUnsaved, (value) => emit('unsavedChange', value))

async function submit(): Promise<void> {
  if (await add(props.taskId, text.value)) {
    text.value = ''
    toast.success('Comment added.')
    // Oldest first, so the new comment is the last one of the last page.
    showPage(Math.ceil(((list.value?.totalCount ?? 0) + 1) / PAGE_SIZE))
  }
}

// ---------- Delete ----------

const isDeleteOpen = ref(false)
const commentToDelete = ref<CommentItem>()

const deletion = useApi(async (id: Guid) => {
  await commentsApi.remove(id)
  return true
})

function askDelete(comment: CommentItem): void {
  deletion.reset() // no old error from an earlier try
  commentToDelete.value = comment
  isDeleteOpen.value = true
}

async function confirmDelete(): Promise<void> {
  if (commentToDelete.value && (await deletion.execute(commentToDelete.value.id))) {
    isDeleteOpen.value = false
    toast.success('Comment deleted.')
    showPage(page.value)
  }
}
</script>

<template>
  <!-- ONE root element, because KeepAlive moves the whole tab in and out of the page. -->
  <div>
    <BaseAlert v-if="error">{{ error.detail ?? error.title }}</BaseAlert>
    <p v-if="isLoading && !list" class="muted">Loading…</p>

    <template v-if="list">
      <p v-if="list.totalCount === 0" class="muted">No comments yet.</p>

      <ul>
        <li v-for="comment in list.items" :key="comment.id">
          <header>
            <strong>{{ comment.author.fullName }}</strong>
            <time :datetime="comment.createdAtUtc">{{ formatDateTime(comment.createdAtUtc) }}</time>
            <button
              v-if="comment.canDelete"
              type="button"
              class="small"
              @click="askDelete(comment)"
            >
              Delete
            </button>
          </header>
          <!-- {{ }} always shows plain text: a comment with <script> in it is only letters, never code. -->
          <p class="text">{{ comment.text }}</p>
        </li>
      </ul>

      <BasePager
        :page="page"
        :page-size="PAGE_SIZE"
        :total-count="list.totalCount"
        item-name="comments"
        @change="showPage"
      />
    </template>

    <form novalidate @submit.prevent="submit">
      <BaseAlert v-if="addError && !addError.isValidation">
        {{ addError.detail ?? addError.title }}
      </BaseAlert>
      <BaseTextarea
        v-model="text"
        label="New comment"
        :rows="3"
        :error="addError?.fieldError('text')"
      />
      <button type="submit" class="primary" :disabled="isAdding">Add comment</button>
    </form>

    <BaseModal v-model="isDeleteOpen" title="Delete comment?">
      <BaseAlert v-if="deletion.error.value">
        {{ deletion.error.value.detail ?? deletion.error.value.title }}
      </BaseAlert>
      <p>This comment will be deleted. This can't be undone.</p>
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
ul {
  display: grid;
  gap: 0.75rem;
  padding: 0;
  list-style: none;
}

li {
  padding: 0.75rem 1rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
}

header {
  display: flex;
  align-items: center;
  gap: 0.75rem;
}

strong {
  color: var(--color-heading);
  font-weight: 600;
}

time,
.muted {
  color: var(--color-text-muted);
}

time {
  font-size: 0.85rem;
}

.text {
  margin-block-start: 0.25rem;
  white-space: pre-line; /* keep the line breaks the user typed */
  overflow-wrap: anywhere;
}

form {
  margin-block-start: 1.5rem;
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
  margin-inline-start: auto; /* pushes the button to the end of the line */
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
  cursor: wait;
}
</style>
