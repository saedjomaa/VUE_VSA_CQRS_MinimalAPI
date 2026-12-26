import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { ProjectSort } from '@/api/projects'
import { useDebounce } from '@/composables/useDebounce'
import { parseProjectFilters, toProjectQuery, type ProjectFilters } from './projectFilters'

/**
 * Composable: the Projects page's filters, kept in the URL (see projectFilters.ts).
 *
 *   const { filters, sort, includeArchived, searchText, updateFilters } = useProjectFilters()
 *
 * - filters:          the filters read from the URL right now (read-only)
 * - sort, includeArchived: for v-model; writing them changes the URL
 * - searchText:       for the search box's v-model; reaches the URL 300 ms after the last key press
 * - updateFilters():  change any filters at once, e.g. updateFilters({ page: 2 })
 */
export function useProjectFilters() {
  const route = useRoute()
  const router = useRouter()

  // The URL is the ONE place the filters are kept. Back/Forward, a reload or a shared link give the same list.
  const filters = computed(() => parseProjectFilters(route.query))

  /** Change some filters = go to the same page with a new query string. */
  function updateFilters(
    changes: Partial<ProjectFilters>,
    options: { replace?: boolean } = {},
  ): void {
    const query = toProjectQuery({ ...filters.value, ...changes })
    // push: a new history entry (Back returns to the previous list); replace: overwrite the current one.
    void (options.replace ? router.replace({ query }) : router.push({ query }))
  }

  // WRITABLE computeds: get reads the URL, set writes it. So v-model works on a value kept in the URL.
  // A new sort or filter starts again at page 1.
  const sort = computed({
    get: () => filters.value.sort,
    set: (value: ProjectSort) => updateFilters({ sort: value, page: 1 }),
  })

  const includeArchived = computed({
    get: () => filters.value.includeArchived,
    set: (value: boolean) => updateFilters({ includeArchived: value, page: 1 }),
  })

  // ---------- Search: the box changes on every key, the URL only after a pause ----------

  const searchText = ref(filters.value.search)
  const debouncedSearch = useDebounce(searchText, 300)

  // Box → URL: 300 ms after the last key press, put the search in the URL (and go back to page 1).
  watch(debouncedSearch, (value) => {
    const search = value.trim()
    if (search !== filters.value.search) {
      updateFilters({ search, page: 1 })
    }
  })

  // URL → box: the URL changed without typing (Back button, a link), so show its search in the box.
  // Both watchers compare first, otherwise each one would keep changing the other.
  watch(
    () => filters.value.search,
    (search) => {
      if (search !== searchText.value.trim()) {
        searchText.value = search
      }
    },
  )

  return { filters, updateFilters, sort, includeArchived, searchText }
}
