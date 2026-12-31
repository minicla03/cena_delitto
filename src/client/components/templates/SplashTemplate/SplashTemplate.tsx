import { Candlestick } from '../../atoms/Candlestick/Candlestick'
import css from './SplashTemplate.module.css'

interface Props {
  title: string
  line: string
  /** Sta svanendo: non deve più fermare i tocchi diretti alla pagina sotto. */
  leaving: boolean
  onSkip(): void
}

/** Apertura: una candela si accende nel buio e rivela il titolo. È solo scena, la pagina è già pronta sotto. */
export function SplashTemplate({ title, line, leaving, onSkip }: Props) {
  return (
    <div className={`${css.splash} ${leaving ? css.leaving : ''}`} aria-hidden="true" onClick={onSkip}>
      <div className={css.scene}>
        <Candlestick lighting />
        <p className={css.title}>{title}</p>
        <p className={css.line}>{line}</p>
      </div>
    </div>
  )
}
