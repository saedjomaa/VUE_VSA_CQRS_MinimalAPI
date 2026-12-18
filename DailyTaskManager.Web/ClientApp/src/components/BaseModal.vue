<script setup lang="ts">
/**
 * A modal dialog, opened and closed with v-model:
 *
 *   <BaseModal v-model="isOpen" title="Log out?">
 *     Are you sure?
 *     <template #footer><button @click="isOpen = false">Cancel</button></template>
 *   </BaseModal>
 *
 * It closes on Esc, on a click on the dark background, and on its ✕ button. Closing = setting the v-model to
 * false, so the PARENT's variable changes (that is the v-model contract the parent opted into).
 */
import { nextTick, ref, useId, watch } from 'vue'

const open = defineModel<boolean>({ required: true })

defineProps<{
  title: string
}>()

// The title's id, so the dialog can say "my name is this heading" (aria-labelledby) for screen readers.
const titleId = useId()

// A template ref: Vue puts the <div ref="dialog"> element here once it is drawn (null while the modal is closed).
const dialog = ref<HTMLElement | null>(null)

// The element that had the focus before the modal opened (usually the button that opened it).
let previousFocus: HTMLElement | null = null

watch(open, async (isOpen) => {
  if (isOpen) {
    previousFocus = document.activeElement as HTMLElement | null
    // "open" just became true, but Vue has NOT drawn the modal yet: it draws the changes a moment later, all
    // together. Here dialog.value is still null. nextTick() waits until the page is updated...
    await nextTick()
    // ...and now the element exists, so we can move the focus into it (then Esc works at once).
    dialog.value?.focus()
  } else {
    // Give the focus back to where it was, so keyboard users don't lose their place.
    previousFocus?.focus()
    previousFocus = null
  }
})

function close(): void {
  open.value = false
}
</script>

<template>
  <!-- Teleport: the modal is WRITTEN here, but DRAWN inside <div id="modals"> at the end of App.vue, outside
       every card and header, so no parent's overflow or z-index can cut or hide it.
       "defer": #modals is drawn by App.vue in the SAME render as this component, so it doesn't exist yet when
       Vue reaches this line. defer = "wait until the whole app is drawn, then move me there". -->
  <Teleport defer to="#modals">
    <!-- @click.self: only a click on the dark background itself, not on the dialog inside it. -->
    <div v-if="open" class="backdrop" @click.self="close">
      <div
        ref="dialog"
        class="dialog"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
        tabindex="-1"
        @keydown.esc="close"
      >
        <header class="dialog-header">
          <h2 :id="titleId">{{ title }}</h2>
          <button type="button" class="close" aria-label="Close" @click="close">✕</button>
        </header>

        <div class="dialog-body">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="dialog-footer">
          <slot name="footer" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0; /* logical shorthand: all four sides = 0, so it covers the whole window */
  z-index: 100;
  display: grid;
  place-items: center;
  padding: 1rem;
  background: var(--color-overlay);
}

.dialog {
  inline-size: 100%;
  max-inline-size: 440px;
  padding: 1.5rem;
  border: 1px solid var(--color-border);
  border-radius: var(--radius);
  background: var(--color-background-soft);
  box-shadow: var(--shadow);
}

.dialog:focus {
  outline: none; /* the focus is moved here by code; the dialog itself needs no focus ring */
}

.dialog-header {
  display: flex;
  align-items: center;
  gap: 1rem;
  margin-block-end: 1rem;
}

.dialog-header h2 {
  flex: 1;
  color: var(--color-heading);
  font-size: 1.25rem;
}

.close {
  padding: 0 0.25rem;
  border: 0;
  background: transparent;
  color: var(--color-text-muted);
  font: inherit;
  cursor: pointer;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  margin-block-start: 1.5rem;
}
</style>
