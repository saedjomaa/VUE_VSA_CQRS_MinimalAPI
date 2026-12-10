import { http } from './http'
import type { IsoDateString } from './types'

/** Matches GetServerTimeResponse (Features/Server/GetServerTime). */
export interface ServerTime {
  utcNow: IsoDateString
  localNow: IsoDateString
  timeZone: string
}

export const serverApi = {
  /** GET /api/server/time (public). */
  async getTime(timeZone?: string): Promise<ServerTime> {
    const response = await http.get<ServerTime>('/server/time', { params: { timeZone } })
    return response.data
  },
}
