import { useEffect } from 'react'
import { useCountdown } from './useCountdown'
import type { Play } from './useSounds'

const LAST_SECONDS = 10

/** Ticchettio negli ultimi secondi di un'attività a tempo. */
export function useTicking(endsAt: number | null, clockOffset: number, play: Play): void {
  const seconds = useCountdown(endsAt, clockOffset)
  useEffect(() => {
    if (seconds > 0 && seconds <= LAST_SECONDS) play('tick')
  }, [seconds, play])
}
