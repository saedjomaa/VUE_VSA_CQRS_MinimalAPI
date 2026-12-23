import type { IsoDateString, IsoDayString } from '@/api/types'

/** A moment in time: "2026-12-09T00:15:36Z" → "Dec 9, 2026", in the user's time zone. */
export function formatDate(value: IsoDateString): string {
  return new Date(value).toLocaleDateString('en', { dateStyle: 'medium' })
}

/**
 * A calendar day (C# DateOnly): "2026-12-31" → "Dec 31, 2026", the same day for everyone.
 * JavaScript reads "2026-12-31" as midnight UTC, which is still Dec 30 in America. So we show it in UTC too.
 */
export function formatDay(value: IsoDayString): string {
  return new Date(value).toLocaleDateString('en', { dateStyle: 'medium', timeZone: 'UTC' })
}
