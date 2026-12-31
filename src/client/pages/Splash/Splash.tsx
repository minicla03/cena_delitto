import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { SplashTemplate } from '../../components/templates/SplashTemplate/SplashTemplate'
import { loadSession } from '../../services/session'
import { sounds } from '../../services/sound/sounds'

/** Entrambe le durate seguono `SplashTemplate.module.css`. */
const SHOWN_FOR_MS = 3600
const FADE_MS = 400
const SEEN_KEY = 'cena:apertura'

type Stage = 'waiting' | 'playing' | 'leaving' | 'gone'

/**
 * Schermata iniziale: una volta per visita, e mai davanti a una partita in corso.
 * Aspetta un tocco perché senza i browser non concedono l'audio, né qui né per il resto della serata.
 */
export function Splash() {
  const { pathname } = useLocation()
  const [stage, setStage] = useState<Stage>(() => (isWelcome(pathname) && !wasSeen() ? 'waiting' : 'gone'))
  const silence = useRef<() => void>(undefined)

  const touch = useCallback(() => {
    if (stage === 'waiting') {
      markSeen()
      silence.current = sounds.playOnTouch('opening')
      setStage('playing')
    }
    if (stage === 'playing') {
      silence.current?.()
      setStage('leaving')
    }
  }, [stage])

  useEffect(() => {
    if (stage === 'gone') return
    window.addEventListener('keydown', touch)
    return () => window.removeEventListener('keydown', touch)
  }, [stage, touch])

  useEffect(() => {
    if (stage !== 'playing' && stage !== 'leaving') return
    const playing = stage === 'playing'
    const timer = setTimeout(() => setStage(playing ? 'leaving' : 'gone'), playing ? SHOWN_FOR_MS : FADE_MS)
    return () => clearTimeout(timer)
  }, [stage])

  if (stage === 'gone') return null
  return (
    <SplashTemplate
      opening="Cena con"
      title="delitto"
      line="Stasera qualcuno mente."
      invite="Tocca per accendere la candela"
      stage={stage}
      onTouch={touch}
    />
  )
}

/** Falso per la partita, la regia e il link di una stanza in cui si è già entrati. */
function isWelcome(pathname: string): boolean {
  const [, section, code = '', page] = pathname.split('/')
  if (section !== 's') return true
  return !page && loadSession(code.toUpperCase(), 'player') === null
}

function wasSeen(): boolean {
  try {
    return sessionStorage.getItem(SEEN_KEY) !== null
  } catch {
    return false
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(SEEN_KEY, '1')
  } catch {
    // Senza archivio ricomparirà alla prossima apertura.
  }
}
