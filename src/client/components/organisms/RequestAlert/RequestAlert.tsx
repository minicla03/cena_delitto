import type { Command } from '../../../../shared/protocol'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import css from './RequestAlert.module.css'

interface Props {
  playerName: string
  seconds: number
  onCommand(command: Command): Promise<void>
}

export function RequestAlert({ playerName, seconds, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  return (
    <section role="alert" className={css.alert}>
      <Heading size="small">{playerName} chiede una votazione</Heading>
      <ErrorText>{error}</ErrorText>
      <div className={css.actions}>
        <Button look="onWax" small disabled={busy} onClick={() => void run({ type: 'vote.start' })}>{`Avvia, ${seconds} s`}</Button>
        <Button look="onWaxOutline" small disabled={busy} onClick={() => void run({ type: 'vote.ignore' })}>Ignora</Button>
      </div>
    </section>
  )
}
