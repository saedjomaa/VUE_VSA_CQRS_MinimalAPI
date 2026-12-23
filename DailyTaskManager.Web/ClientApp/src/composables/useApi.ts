import { ref, shallowRef } from 'vue'
import { toApiError, type ApiError } from '@/api/apiError'

export interface UseApiOptions {
  /** Call the API right away (only for calls without arguments, e.g. a page's first load). */
  immediate?: boolean
}

/**
 * Composable: wraps ONE API call with the reactive state every page needs.
 *
 *   const { data, error, isLoading, execute } = useApi(projectsApi.get)
 *   await execute(projectId)
 *
 * - data:      the last successful result (undefined before the first success)
 * - error:     the last ApiError, or null (cleared when a new call starts)
 * - isLoading: true while a call is running (show a spinner, disable the button)
 * - execute(): calls the API with the same arguments as the wrapped function. It never throws:
 *              it returns the result, or undefined on failure (then read `error`).
 *
 * The types come from the wrapped function: useApi(projectsApi.get) knows execute() takes a Guid and that
 * data is a ProjectDetails.
 */
export function useApi<TArgs extends unknown[], TResult>(
  request: (...args: TArgs) => Promise<TResult>,
  options: UseApiOptions = {},
) {
  // shallowRef: Vue only watches REPLACING the whole value (data.value = result), not changes inside it. That is
  // all we need, because every answer replaces the old one, and it is less work for Vue with big lists.
  // So never change the data from the inside: data.value.items.push(...) would NOT update the screen.
  const data = shallowRef<TResult>()
  const error = ref<ApiError | null>(null)
  const isLoading = ref(false)

  // If the user clicks twice, two calls run at once and may finish in any order. Each call gets a number;
  // only the LATEST call may write its answer, so an older, slower answer never overwrites a newer one.
  let latestCall = 0

  async function execute(...args: TArgs): Promise<TResult | undefined> {
    const call = ++latestCall
    isLoading.value = true
    error.value = null

    try {
      const result = await request(...args)
      if (call === latestCall) {
        data.value = result
      }
      return result
    } catch (caught) {
      if (call === latestCall) {
        error.value = toApiError(caught)
      }
      return undefined
    } finally {
      if (call === latestCall) {
        isLoading.value = false
      }
    }
  }

  /** Back to the start: no data, no error. */
  function reset(): void {
    latestCall++
    data.value = undefined
    error.value = null
    isLoading.value = false
  }

  if (options.immediate) {
    // Only meaningful for functions without arguments; see UseApiOptions.immediate.
    void execute(...([] as unknown as TArgs))
  }

  return { data, error, isLoading, execute, reset }
}
