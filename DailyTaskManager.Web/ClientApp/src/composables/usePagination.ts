import { computed, toValue, type MaybeRefOrGetter } from 'vue'

export interface UsePaginationOptions {
  /** The current page, from 1. */
  page: MaybeRefOrGetter<number>
  pageSize: MaybeRefOrGetter<number>
  /** All items on every page (PagedResponse.totalCount). */
  totalCount: MaybeRefOrGetter<number>
}

/**
 * Composable: the numbers a pager needs, worked out from the page, the page size and the total count.
 * It only CALCULATES; the page decides how to change pages (here: by changing ?page= in the URL).
 *
 *   page 2, pageSize 10, totalCount 23 →
 *   pageCount 3, hasPrevious true, hasNext true, firstItem 11, lastItem 20
 */
export function usePagination(options: UsePaginationOptions) {
  const page = computed(() => toValue(options.page))
  const pageSize = computed(() => toValue(options.pageSize))
  const totalCount = computed(() => toValue(options.totalCount))

  /** At least 1, so an empty list is "page 1 of 1". */
  const pageCount = computed(() => Math.max(1, Math.ceil(totalCount.value / pageSize.value)))

  const hasPrevious = computed(() => page.value > 1)
  const hasNext = computed(() => page.value < pageCount.value)

  /** The number of the first item on this page ("Showing 11–20 of 23"); 0 when there are none. */
  const firstItem = computed(() =>
    totalCount.value === 0 ? 0 : (page.value - 1) * pageSize.value + 1,
  )
  const lastItem = computed(() => Math.min(page.value * pageSize.value, totalCount.value))

  return { pageCount, hasPrevious, hasNext, firstItem, lastItem }
}
