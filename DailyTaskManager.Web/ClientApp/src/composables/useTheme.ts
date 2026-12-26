/**
 * The light/dark theme. App.vue calls provideTheme() once; any component below it, however deep, can then call
 * useTheme(), without passing props through every component in between.
 *
 * The colors themselves are in assets/base.css. All we do here is write <html data-theme="light|dark">.
 */
import {
  computed,
  inject,
  onUnmounted,
  provide,
  ref,
  type ComputedRef,
  type InjectionKey,
} from 'vue'

export type Theme = 'light' | 'dark'

interface ThemeService {
  /** The theme on screen now. Read-only: change it with toggleTheme(). */
  theme: ComputedRef<Theme>
  toggleTheme: () => void
}

const themeKey: InjectionKey<ThemeService> = Symbol('theme')

/** localStorage is fine for a color preference. Never for a token (see stores/auth.ts). */
const STORAGE_KEY = 'theme'

/** The user's earlier choice, or null = never chosen. Anybody can edit localStorage, so check the value. */
function readSavedTheme(): Theme | null {
  const saved = localStorage.getItem(STORAGE_KEY)
  return saved === 'light' || saved === 'dark' ? saved : null
}

/** Called first thing in main.ts, so a reload doesn't show the wrong colors for a moment. */
export function applySavedTheme(): void {
  const saved = readSavedTheme()
  if (saved) {
    document.documentElement.dataset.theme = saved
  }
}

/** Only in App.vue. */
export function provideTheme(): void {
  // Until the user presses the button, we follow the operating system, also when it changes while we are open.
  const systemDark = window.matchMedia('(prefers-color-scheme: dark)')
  const isSystemDark = ref(systemDark.matches)
  const onSystemChange = (event: MediaQueryListEvent) => (isSystemDark.value = event.matches)
  systemDark.addEventListener('change', onSystemChange)
  onUnmounted(() => systemDark.removeEventListener('change', onSystemChange))

  const chosen = ref(readSavedTheme())
  const theme = computed<Theme>(() => chosen.value ?? (isSystemDark.value ? 'dark' : 'light'))

  function toggleTheme(): void {
    chosen.value = theme.value === 'dark' ? 'light' : 'dark'
    localStorage.setItem(STORAGE_KEY, chosen.value)
    applySavedTheme()
  }

  // provide: every component under App.vue can now inject() this object.
  provide(themeKey, { theme, toggleTheme })
}

/** The theme, in any component (inside <script setup>). */
export function useTheme(): ThemeService {
  const service = inject(themeKey)
  if (!service) {
    throw new Error('useTheme(): call provideTheme() in App.vue.')
  }
  return service
}
