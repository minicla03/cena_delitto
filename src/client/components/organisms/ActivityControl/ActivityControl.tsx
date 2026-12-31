import { useState } from 'react'
import type { Command } from '../../../../shared/protocol'
import type { AdminActivity } from '../../../../shared/views'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { ConfirmDialog } from '../../molecules/ConfirmDialog/ConfirmDialog'
import { Countdown } from '../../molecules/Countdown/Countdown'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'
import css from './ActivityControl.module.css'

interface Props {
  activity: AdminActivity | null
  /** Chi si sta difendendo. */
  characterName: string
  clockOffset: number
  onCommand(command: Command): Promise<void>
}

type Question = 'accusation.start' | 'accusation.reveal' | 'activity.cancel'

/** Votazioni, difese e accusa finale: mostra solo ciò che si può fare adesso. */
export function ActivityControl({ activity, characterName, clockOffset, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const [question, setQuestion] = useState<Question | null>(null)

  const action = (label: string, type: Exclude<Command['type'], 'accusation.start' | 'accusation.reveal'> & PlainCommand, look: 'onWax' | 'onWaxOutline' | 'outline' = 'outline') => (
    <Button look={look} disabled={busy} onClick={() => void run({ type })}>{label}</Button>
  )
  const answer = (type: Question) => {
    setQuestion(null)
    void run({ type })
  }

  return (
    <section className={activity ? css.active : css.idle} aria-label="Votazioni e accuse">
      <ErrorText>{error}</ErrorText>

      {!activity && (
        <div className={stack.bar}>
          {action('Avvia una votazione', 'vote.start')}
          <Button look="outline" disabled={busy} onClick={() => setQuestion('accusation.start')}>Avvia l’accusa finale</Button>
        </div>
      )}

      {activity?.kind === 'vote' && (
        <>
          <Heading size="small">Votazione in corso</Heading>
          <p>{`Hanno votato ${activity.done} su ${activity.total}`}</p>
          {action('Annulla la votazione', 'activity.cancel', 'onWaxOutline')}
        </>
      )}

      {activity?.kind === 'defense' && (
        <>
          <Heading size="small">{activity.endsAt === null ? `Tocca a ${characterName} difendersi` : `Si difende ${characterName}`}</Heading>
          <div className={stack.bar}>
            {activity.endsAt === null ? action('Avvia la difesa', 'defense.start', 'onWax') : action('Termina ora', 'defense.end', 'onWax')}
            {activity.endsAt === null && action('Salta', 'defense.skip', 'onWaxOutline')}
          </div>
        </>
      )}

      {activity?.kind === 'accusation' && (
        <>
          <Heading size="small">Accusa finale in corso</Heading>
          <p>{`Hanno confermato ${activity.done} su ${activity.total}`}</p>
          <Button look="onWaxOutline" disabled={busy} onClick={() => setQuestion('activity.cancel')}>Annulla l’accusa finale</Button>
        </>
      )}

      {activity?.kind === 'awaitingReveal' && (
        <>
          <Heading size="small">Le accuse sono raccolte</Heading>
          <p>I giocatori aspettano la verità. Prenditi il tuo momento.</p>
          <div className={stack.bar}>
            <Button look="onWax" disabled={busy} onClick={() => setQuestion('accusation.reveal')}>Rivela la soluzione</Button>
            <Button look="onWaxOutline" disabled={busy} onClick={() => setQuestion('activity.cancel')}>Rifai l’accusa</Button>
          </div>
        </>
      )}

      {activity && activity.endsAt !== null && (
        <Countdown endsAt={activity.endsAt} duration={activity.duration} clockOffset={clockOffset} />
      )}

      {question === 'accusation.start' && (
        <ConfirmDialog title="Avviare l’accusa finale?" confirmLabel="Avvia" onConfirm={() => answer(question)} onCancel={() => setQuestion(null)}>
          <p>Ognuno indicherà il colpevole. Dopo potrai rivelare la soluzione.</p>
        </ConfirmDialog>
      )}
      {question === 'activity.cancel' && (
        <ConfirmDialog title="Cancellare le accuse?" confirmLabel="Cancella le accuse" onConfirm={() => answer(question)} onCancel={() => setQuestion(null)}>
          <p>Ciò che i giocatori hanno scritto finora andrà perso. Potrai avviare di nuovo l’accusa finale.</p>
        </ConfirmDialog>
      )}
      {question === 'accusation.reveal' && (
        <ConfirmDialog title="Rivelare la soluzione?" confirmLabel="Rivela a tutti" onConfirm={() => answer(question)} onCancel={() => setQuestion(null)}>
          <p>La serata si conclude e non si torna indietro.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

/** I comandi che non hanno bisogno di altri dati. */
type PlainCommand = 'vote.start' | 'activity.cancel' | 'defense.start' | 'defense.end' | 'defense.skip'
