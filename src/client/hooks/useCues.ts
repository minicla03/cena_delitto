import { useEffect, useRef } from 'react'
import type { Play } from './useSounds'

/**
 * Fa suonare ciò che è cambiato rispetto a prima: tuono quando si spengono le luci, rintocco
 * all'arrivo di un indizio. Gli indizi arrivati al buio si annunciano quando torna la luce.
 */
export function useCues(blackoutId: string | null, clueIds: string[], play: Play): void {
  const known = useRef<{ blackoutId: string | null; clueIds: string[] } | null>(null)

  useEffect(() => {
    const before = known.current
    if (blackoutId !== null) {
      known.current = { blackoutId, clueIds: before?.clueIds ?? clueIds }
      if (before && before.blackoutId !== blackoutId) play('thunder')
      return
    }
    known.current = { blackoutId, clueIds }
    if (before && clueIds.some((id) => !before.clueIds.includes(id))) play('clue')
  }, [blackoutId, clueIds, play])
}
