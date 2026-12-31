import { useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { SplashTemplate } from '../../components/templates/SplashTemplate/SplashTemplate'
import { loadSession } from '../../services/session'

/** Entrambe le durate seguono `SplashTemplate.module.css`. */
const SHOWN_FOR_MS = 3600
const FADE_MS = 400
const SEEN_KEY = 'cena:apertura'

/** Schermata iniziale: una volta per visita, e mai davanti a una partita in corso. */
export function Splash() {
  const { pathname } = useLocation()
  const [stage, setStage] = useState<'shown' | 'leaving' | 'gone'>(() => (isWelcome(pathname) && !wasSeen() ? 'shown' : 'gone'))

  useEffect(() => {
    if (stage === 'gone') return
    markSeen()
    if (stage === 'leaving') {
      const timer = setTimeout(() => setStage('gone'), FADE_MS)
      return () => clearTimeout(timer)
    }
    const leave = () => setStage('leaving')
    const timer = setTimeout(leave, SHOWN_FOR_MS)
    window.addEventListener('keydown', leave)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', leave)
    }
  }, [stage])

  if (stage === 'gone') return null
  return (
    <SplashTemplate
      opening="Cena con"
      title="delitto"
      line="Stasera qualcuno mente."
      leaving={stage === 'leaving'}
      onSkip={() => setStage('leaving')}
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
