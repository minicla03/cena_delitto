import { useCallback, useState } from 'react'

/** Ricorda su questo dispositivo quali elementi sono già stati visti. */
export function useSeen(key: string, ids: string[]): { unseen: ReadonlySet<string>; markSeen(): void } {
  const [seen, setSeen] = useState(() => read(key))
  const markSeen = useCallback(() => {
    setSeen(new Set(ids))
    try {
      localStorage.setItem(key, JSON.stringify(ids))
    } catch {
      // Senza archivio varrà solo finché la pagina è aperta.
    }
  }, [key, ids])
  return { unseen: new Set(ids.filter((id) => !seen.has(id))), markSeen }
}

function read(key: string): ReadonlySet<string> {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return new Set(Array.isArray(saved) ? saved.map(String) : [])
  } catch {
    return new Set()
  }
}
