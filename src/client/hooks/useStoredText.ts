import { useCallback, useState } from 'react'

/** Testo che questo dispositivo ricorda anche cambiando sezione o ricaricando. */
export function useStoredText(key: string, initial: string): [string, (text: string) => void] {
  const [text, setText] = useState(() => {
    try {
      return localStorage.getItem(key) ?? initial
    } catch {
      return initial
    }
  })
  const save = useCallback(
    (next: string) => {
      setText(next)
      try {
        localStorage.setItem(key, next)
      } catch {
        // Senza archivio vale finché la sezione è aperta.
      }
    },
    [key],
  )
  return [text, save]
}
