/**
 * Toasts: short messages in a corner of the screen that close themselves after a few seconds.
 *
 * It is a Vue PLUGIN: an object with an install(app) function, run ONCE in main.ts by app.use(createToast()),
 * exactly like app.use(router) and app.use(createPinia()). install() creates ONE toast service for the whole app
 * and "provides" it, so every component can take it with useToast():
 *
 *   const toast = useToast()
 *   toast.success('Project saved.')
 *
 * The messages are drawn by <ToastContainer /> in App.vue.
 */
import { inject, reactive, readonly, type InjectionKey, type Plugin } from 'vue'

export type ToastType = 'success' | 'error' | 'info'

export interface Toast {
  id: number
  type: ToastType
  message: string
}

export interface ToastService {
  /** The toasts on screen now, oldest first. Read-only: change them only through the functions below. */
  readonly items: readonly Toast[]
  success(message: string): void
  error(message: string): void
  info(message: string): void
  dismiss(id: number): void
}

/** How long a toast stays on screen. */
const DURATION_MS = 4000

// The "name" of the provided value. A Symbol can't clash with another provide(), and InjectionKey<ToastService>
// tells TypeScript what inject(toastKey) returns.
const toastKey: InjectionKey<ToastService> = Symbol('toast')

function createToastService(): ToastService {
  // reactive(): when a toast is added or removed, every component that shows the list is redrawn.
  const items = reactive<Toast[]>([])
  let nextId = 1

  function dismiss(id: number): void {
    const index = items.findIndex((toast) => toast.id === id)
    if (index !== -1) {
      items.splice(index, 1)
    }
  }

  function show(type: ToastType, message: string): void {
    // A unique id: TransitionGroup needs a :key to know WHICH toast came in or went out.
    const id = nextId++
    items.push({ id, type, message })
    setTimeout(() => dismiss(id), DURATION_MS)
  }

  return {
    // readonly(): components can read the list, but items.push(...) from outside is a TypeScript error and a
    // warning at run time. Only show() and dismiss() change it.
    items: readonly(items),
    success: (message) => show('success', message),
    error: (message) => show('error', message),
    info: (message) => show('info', message),
    dismiss,
  }
}

/** The plugin. In main.ts: app.use(createToast()). */
export function createToast(): Plugin {
  return {
    install(app) {
      // provide: put the service into the app, under the key toastKey. Every component can inject() it.
      app.provide(toastKey, createToastService())
    },
  }
}

/** The toast service, in any component (inside <script setup>). */
export function useToast(): ToastService {
  // inject: take what the plugin provided. undefined = app.use(createToast()) is missing in main.ts.
  const toast = inject(toastKey)
  if (!toast) {
    throw new Error('useToast(): add app.use(createToast()) in main.ts.')
  }
  return toast
}
