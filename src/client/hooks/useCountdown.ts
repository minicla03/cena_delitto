import { useCallback, useSyncExternalStore } from 'react'

const TICK_MS = 250

/**
 * Secondi interi che mancano a `endsAt`, mai negativi.
 * `clockOffset` è lo scarto tra orologio del server e del telefono, in millisecondi.
 */
export function useCountdown(endsAt: number | null, clockOffset: number): number {
  const remaining = useCallback(
    () => (endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - Date.now() - clockOffset) / 1000))),
    [endsAt, clockOffset],
  )
  return useSyncExternalStore(everyTick, remaining)
}

function everyTick(onTick: () => void): () => void {
  const timer = setInterval(onTick, TICK_MS)
  return () => clearInterval(timer)
}
