import { useCountdown } from '../../../hooks/useCountdown'
import { Candle } from '../../atoms/Candle/Candle'
import css from './Countdown.module.css'
import { clockText } from './clock-text'

interface Props {
  endsAt: number
  /** Durata intera, in secondi. */
  duration: number
  clockOffset: number
}

/** Il tempo che resta, in cifre e come candela che si consuma. */
export function Countdown({ endsAt, duration, clockOffset }: Props) {
  const seconds = useCountdown(endsAt, clockOffset)
  return (
    <div className={css.countdown}>
      <Candle fraction={seconds / duration} />
      <div role="timer" aria-label="Tempo rimasto" className={css.digits}>
        {clockText(seconds)}
      </div>
    </div>
  )
}
