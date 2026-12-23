/**
 * Types shared by several API modules. Each module (auth.ts, projects.ts, ...) declares its own types next to its
 * calls, matching the C# records of its slices by hand (camelCase, like the JSON).
 */

/** A C# Guid travels as a string: "01a25827-db07-7914-b275-0ce357c66036". */
export type Guid = string

/** A C# DateTime / DateTimeOffset travels as an ISO 8601 string in UTC: "2026-12-09T00:15:36.71Z".
 *  Convert with new Date(value) only where it is shown. */
export type IsoDateString = string

/** A C# DateOnly travels as a calendar day without a time: "2026-12-31". Show it with formatDay (utils/dates.ts). */
export type IsoDayString = string

/** Matches PagedResponse<T> in Common/Paging. */
export interface PagedResponse<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}
