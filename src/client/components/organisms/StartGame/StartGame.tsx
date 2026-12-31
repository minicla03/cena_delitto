import { useState } from 'react'
import type { Command } from '../../../../shared/protocol'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'

interface Props {
  /** Nomi dei giocatori senza personaggio. */
  unassigned: string[]
  hasCulprit: boolean
  hasSolution: boolean
  distributed: boolean
  onCommand(command: Command): Promise<void>
}

export function StartGame({ unassigned, hasCulprit, hasSolution, distributed, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const [asking, setAsking] = useState(false)
  const warnings = [
    unassigned.length > 0 && `Senza personaggio: ${unassigned.join(', ')}`,
    !hasCulprit && 'Nessun personaggio è segnato come colpevole',
    !hasSolution && 'Manca la soluzione',
  ].filter((warning) => warning !== false)

  const start = () => {
    setAsking(false)
    void run({ type: 'game.start' })
  }

  return (
    <div className={stack.stack}>
      <Heading level={1}>Prima della serata</Heading>
      <ErrorText>{error}</ErrorText>
      {distributed ? (
        <p>I personaggi sono distribuiti: ognuno vede già la propria busta.</p>
      ) : (
        <>
          <p>Quando le assegnazioni sono definitive, distribuisci i personaggi: ognuno potrà aprire la propria busta e preparare il costume.</p>
          <Button look="outline" disabled={busy} onClick={() => void run({ type: 'cast.distribute' })}>Distribuisci i personaggi</Button>
        </>
      )}
      <p>A tavola pronta, comincia dal primo atto.</p>
      <Button disabled={busy} onClick={() => setAsking(true)}>Inizia la serata</Button>
      {asking && (
        <ConfirmDialog title="Cominciamo?" confirmLabel="Inizia" onConfirm={start} onCancel={() => setAsking(false)}>
          {warnings.length === 0 && <p>È tutto pronto.</p>}
          {warnings.map((warning) => <p key={warning}>{warning}</p>)}
        </ConfirmDialog>
      )}
    </div>
  )
}
