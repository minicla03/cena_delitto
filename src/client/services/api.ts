import type { Organizer, OrganizerChange } from '../../shared/organizers'
import { AppError, type AppErrorCode } from '../errors'

export const api = {
  createRoom: (password: string) => request<{ code: string; token: string }>('/rooms', { password }),
  organizers: (password: string, change?: OrganizerChange) =>
    request<{ organizers: Organizer[] }>('/organizers', { password, change }),
  findRoom: (code: string) => request<{ code: string; title: string }>(`/rooms/${encodeURIComponent(code)}`),
  join: (code: string, name: string) => request<{ token: string; rejoinCode: string }>(`/rooms/${code}/players`, { name }),
  rejoin: (code: string, rejoinCode: string) => request<{ token: string }>(`/rooms/${code}/rejoin`, { rejoinCode }),
  adminLogin: (code: string, password: string) => request<{ token: string }>(`/rooms/${code}/admin`, { password }),
}

export function socketUrl(code: string): string {
  const url = new URL(`/api/rooms/${code}/ws`, location.href)
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  return url.href
}

async function request<T>(path: string, body?: object): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method: body ? 'POST' : 'GET',
    ...(body && { headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }),
  }).catch(() => {
    throw new AppError('offline')
  })
  const data: unknown = await response.json().catch(() => null)
  if (!response.ok) throw new AppError((data as { error?: AppErrorCode } | null)?.error ?? 'offline')
  return data as T
}
