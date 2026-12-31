/** Il limite è ampio perché a cena tutti i telefoni condividono lo stesso indirizzo. */
const MAX_FAILURES = 20
const WINDOW_MS = 15 * 60_000

/** Per una stanza intera: chi cambia indirizzo di continuo non deve poter provare tutti i codici. */
export const MAX_ROOM_FAILURES = 60

export type Attempts = Record<string, { count: number; since: number }>

export function isBlocked(attempts: Attempts, key: string, now: number, max = MAX_FAILURES): boolean {
  const entry = attempts[key]
  return entry !== undefined && now - entry.since < WINDOW_MS && entry.count >= max
}

export function recordFailure(attempts: Attempts, key: string, now: number): Attempts {
  const recent = Object.fromEntries(Object.entries(attempts).filter(([, entry]) => now - entry.since < WINDOW_MS))
  const entry = recent[key] ?? { count: 0, since: now }
  return { ...recent, [key]: { ...entry, count: entry.count + 1 } }
}

export function forgive(attempts: Attempts, key: string): Attempts {
  const entry = attempts[key]
  return entry ? { ...attempts, [key]: { ...entry, count: entry.count - 1 } } : attempts
}

/** Una linea IPv6 dispone di miliardi di indirizzi con lo stesso inizio: contano come uno solo. */
export function networkOf(address: string): string {
  if (!address.includes(':')) return address
  const [start = '', end] = address.split('::')
  const groups = (text = '') => (text ? text.split(':') : [])
  const [before, after] = [groups(start), groups(end)]
  const zeros = Array.from({ length: Math.max(0, 8 - before.length - after.length) }, () => '0')
  return [...before, ...zeros, ...after].slice(0, 4).join(':')
}
