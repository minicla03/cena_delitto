import type { PlayerView } from '../../../../shared/views'
import { useCountdown } from '../../../hooks/useCountdown'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { clockText } from '../../molecules/Countdown/clock-text'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'

interface Props {
  request: PlayerView['request']
  clockOffset: number
  onRequest(): Promise<void>
}

export function VoteRequestBar({ request, clockOffset, onRequest }: Props) {
  const { run, busy, error } = useSubmit(onRequest)
  const wait = useCountdown(request.until, clockOffset)
  if (request.state === 'unavailable') return null

  const label =
    request.state === 'pending'
      ? 'Richiesta inviata al regista'
      : wait > 0
        ? `Potrai richiederla tra ${clockText(wait)}`
        : 'Chiedi una votazione'

  return (
    <div className={stack.tight}>
      <ErrorText>{error}</ErrorText>
      <Button look="outline" disabled={busy || request.state === 'pending' || wait > 0} onClick={() => void run()}>
        {label}
      </Button>
    </div>
  )
}
