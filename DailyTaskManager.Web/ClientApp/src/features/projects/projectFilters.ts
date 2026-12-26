/**
 * The Projects page keeps its filters in the URL:
 *
 *   /projects?search=web&sort=name&archived=true&page=2
 *
 * so a reload, a shared link or the browser's Back button shows the same list. This file turns the URL's
 * query string into typed filters and back. Default values are left out of the URL (/projects = all defaults).
 */
import type { LocationQuery, LocationQueryRaw } from 'vue-router'
import type { ProjectSort } from '@/api/projects'

export interface ProjectFilters {
  search: string
  sort: ProjectSort
  includeArchived: boolean
  page: number
}

/** The sort values, in the order the page offers them. Same list as GetProjectsQuery.SortOptions in C#. */
export const projectSorts: readonly ProjectSort[] = ['-createdAt', 'createdAt', 'name', '-name']

export const defaultProjectFilters: ProjectFilters = {
  search: '',
  sort: '-createdAt',
  includeArchived: false,
  page: 1,
}

/** The API rejects a longer search (GetProjectsQueryValidator). */
const maxSearchLength = 100

/** ?a=1&a=2 gives an array; we use the first value. A missing value gives undefined. */
function first(value: LocationQuery[string] | undefined): string | undefined {
  const single = Array.isArray(value) ? value[0] : value
  return single ?? undefined
}

/**
 * URL → filters. Anyone can type anything in the address bar, so every value is checked:
 * a wrong value becomes the default instead of a 400 from the API.
 */
export function parseProjectFilters(query: LocationQuery): ProjectFilters {
  const sort = first(query.sort)
  const page = Number(first(query.page))

  return {
    search: (first(query.search) ?? '').trim().slice(0, maxSearchLength),
    sort: projectSorts.includes(sort as ProjectSort)
      ? (sort as ProjectSort)
      : defaultProjectFilters.sort,
    includeArchived: first(query.archived) === 'true',
    page: Number.isInteger(page) && page >= 1 ? page : defaultProjectFilters.page,
  }
}

/** Filters → URL. Only the values that differ from the defaults, so the address stays short. */
export function toProjectQuery(filters: ProjectFilters): LocationQueryRaw {
  const query: LocationQueryRaw = {}
  if (filters.search) query.search = filters.search
  if (filters.sort !== defaultProjectFilters.sort) query.sort = filters.sort
  if (filters.includeArchived) query.archived = 'true'
  if (filters.page !== defaultProjectFilters.page) query.page = String(filters.page)
  return query
}
