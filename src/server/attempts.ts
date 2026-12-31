/** Il limite è ampio perché a cena tutti i telefoni condividono lo stesso indirizzo. */
const MAX_FAILURES = 20
const WINDOW_MS = 15 * 60_000

export type Attempts = Record<string, { count: number; since: number }>

export function isBlocked(attempts: Attempts, address: string, now: number): boolean {
  const entry = attempts[address]
  return entry !== undefined && now - entry.since < WINDOW_MS && entry.count >= MAX_FAILURES
}

export function recordFailure(attempts: Attempts, address: string, now: number): Attempts {
  const recent = Object.fromEntries(Object.entries(attempts).filter(([, entry]) => now - entry.since < WINDOW_MS))
  const entry = recent[address] ?? { count: 0, since: now }
  return { ...recent, [address]: { ...entry, count: entry.count + 1 } }
}

export function forgive(attempts: Attempts, address: string): Attempts {
  const entry = attempts[address]
  return entry ? { ...attempts, [address]: { ...entry, count: entry.count - 1 } } : attempts
}
