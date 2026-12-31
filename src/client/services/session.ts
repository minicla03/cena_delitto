export type Role = 'admin' | 'player'

const key = (code: string, role: Role) => `cena:${role}:${code}`

/** Usata se il browser vieta l'archivio, per esempio in navigazione privata. */
const fallback = new Map<string, string>()

export function loadSession(code: string, role: Role): string | null {
  try {
    return localStorage.getItem(key(code, role)) ?? fallback.get(key(code, role)) ?? null
  } catch {
    return fallback.get(key(code, role)) ?? null
  }
}

export function saveSession(code: string, role: Role, token: string): void {
  try {
    localStorage.setItem(key(code, role), token)
  } catch {
    fallback.set(key(code, role), token)
  }
}

export function clearSession(code: string, role: Role): void {
  fallback.delete(key(code, role))
  try {
    localStorage.removeItem(key(code, role))
  } catch {
    // Senza archivio non c'è nulla da togliere.
  }
}

/** I codici delle stanze di cui questo dispositivo ha la regia. */
export function adminRooms(): string[] {
  const prefix = key('', 'admin')
  let saved: string[] = []
  try {
    saved = Object.keys(localStorage)
  } catch {
    // Senza archivio restano quelle aperte in questa visita.
  }
  const keys = new Set([...saved, ...fallback.keys()].filter((name) => name.startsWith(prefix)))
  return [...keys].map((name) => name.slice(prefix.length)).sort()
}
