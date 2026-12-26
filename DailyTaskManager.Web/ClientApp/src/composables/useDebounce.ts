import {
  onWatcherCleanup,
  readonly,
  ref,
  toValue,
  watch,
  type MaybeRefOrGetter,
  type Ref,
} from 'vue'

/**
 * Composable: a copy of a value that changes only after the value has STOPPED changing for `delayMs`.
 *
 *   const searchText = ref('')                       // changes on every key press
 *   const debouncedSearch = useDebounce(searchText)  // changes 300 ms after the last key press
 *
 * Typing "web" quickly: searchText changes 3 times, debouncedSearch once ("web"), so the page sends ONE request.
 */
export function useDebounce<T>(source: MaybeRefOrGetter<T>, delayMs = 300): Readonly<Ref<T>> {
  // toValue(): works with a ref (reads .value), a getter function (calls it) or a plain value.
  const debounced = ref(toValue(source)) as Ref<T>

  watch(
    () => toValue(source),
    (value) => {
      // Start a timer: in delayMs, copy the new value.
      const timer = setTimeout(() => {
        debounced.value = value
      }, delayMs)

      // onWatcherCleanup (Vue 3.5): "run this BEFORE this watcher runs again, or when it is stopped".
      // Another key press before the timer fires → the old timer is cancelled, a new one starts.
      // The page is closed while a timer is waiting → the watcher stops → the timer is cancelled too.
      onWatcherCleanup(() => clearTimeout(timer))
    },
  )

  // readonly(): the page reads the debounced value; only the timer above writes it.
  return readonly(debounced) as Readonly<Ref<T>>
}
