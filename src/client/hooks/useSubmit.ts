import { useCallback, useRef, useState } from 'react'
import { errorMessage } from '../errors'

export interface Submit<A extends unknown[]> {
  run(...args: A): Promise<void>
  busy: boolean
  error: string | null
}

/** Esegue un'azione alla volta: un doppio tocco non la invia due volte. */
export function useSubmit<A extends unknown[]>(action: (...args: A) => Promise<void>): Submit<A> {
  const running = useRef(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const run = useCallback(
    async (...args: A) => {
      if (running.current) return
      running.current = true
      setBusy(true)
      setError(null)
      try {
        await action(...args)
      } catch (reason) {
        setError(errorMessage(reason))
      } finally {
        running.current = false
        setBusy(false)
      }
    },
    [action],
  )
  return { run, busy, error }
}
