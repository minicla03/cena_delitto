import { Button } from '../../atoms/Button/Button'
import { Paper } from '../../atoms/Paper/Paper'
import css from './RejoinCode.module.css'

interface Props {
  code: string
  onContinue(): void
}

export function RejoinCode({ code, onContinue }: Props) {
  return (
    <div className={css.wrap}>
      <Paper>
        <p>Sei dentro. Segnati questo codice: ti serve se cambi telefono.</p>
        <p className={css.code}>{code}</p>
      </Paper>
      <Button onClick={onContinue}>Vai al gioco</Button>
    </div>
  )
}
