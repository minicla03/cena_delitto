import type { CSSProperties } from 'react'
import { Candlestick } from '../../atoms/Candlestick/Candlestick'
import { DaggerShadow } from '../../atoms/DaggerShadow/DaggerShadow'
import css from './SplashTemplate.module.css'

interface Props {
  /** Parole piccole sopra il titolo. */
  opening: string
  title: string
  line: string
  /** Invito a toccare, finché la candela è spenta. */
  invite: string
  /** `leaving` svanisce e non ferma più i tocchi diretti alla pagina sotto. */
  stage: 'waiting' | 'playing' | 'leaving'
  onTouch(): void
}

/**
 * Apertura: al tocco una candela si accende nel buio, sul muro sale l'ombra di un pugnale e affiora
 * il titolo; alla fine l'ombra scatta e la luce vacilla. È solo scena, la pagina è già pronta sotto.
 */
export function SplashTemplate({ opening, title, line, invite, stage, onTouch }: Props) {
  return (
    <div className={`${css.splash} ${css[stage] ?? ''}`} aria-hidden="true" onClick={onTouch}>
      <div className={css.wall} />
      <div className={css.stage}>
        <div className={css.shadow}>
          <div className={css.tremble}><DaggerShadow /></div>
        </div>
        <div className={css.candle}><Candlestick state={stage === 'waiting' ? 'out' : 'lighting'} /></div>
        {stage === 'waiting' && <p className={css.invite}>{invite}</p>}
        <p className={css.opening}>{opening}</p>
        <p className={css.title}>
          {[...title].map((letter, index) => (
            <span key={index} style={{ '--index': index } as CSSProperties}>{letter}</span>
          ))}
        </p>
        <p className={css.line}>{line}</p>
      </div>
    </div>
  )
}
