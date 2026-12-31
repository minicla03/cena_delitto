import { useCallback, useState } from 'react'
import { sounds } from '../services/sound/sounds'
import type { Sound } from '../services/sound/synth'

export type Play = (sound: Sound) => void

const play: Play = (sound) => void sounds.play(sound)
const playOnTouch: Play = (sound) => void sounds.playOnTouch(sound)

export function useSounds(): { enabled: boolean; setEnabled(enabled: boolean): void; play: Play; playOnTouch: Play } {
  const [enabled, setState] = useState(sounds.enabled)
  const setEnabled = useCallback((next: boolean) => {
    sounds.setEnabled(next)
    setState(next)
    // Un assaggio: conferma che si sente davvero.
    playOnTouch('clue')
  }, [])
  return { enabled, setEnabled, play, playOnTouch }
}
