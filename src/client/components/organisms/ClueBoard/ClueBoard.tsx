import type { Command } from '../../../../shared/protocol'
import type { Clue } from '../../../../shared/story'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import { recipientsText } from '../recipients-text'
import stack from '../stack.module.css'
import css from './ClueBoard.module.css'

interface Props {
  clues: Clue[]
  characters: { id: string; name: string }[]
  currentActId: string | null
  unlocked: Record<string, number>
  onCommand(command: Command): Promise<void>
}

export function ClueBoard({ clues, characters, currentActId, unlocked, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const isCurrent = (clue: Clue) => clue.actId !== null && clue.actId === currentActId

  const list = (title: string, items: Clue[]) =>
    items.length > 0 && (
      <section aria-label={title}>
        <Heading size="small">{title}</Heading>
        <ul>
          {items.map((clue) => {
            const name = clue.title || 'Senza titolo'
            const isOpen = clue.id in unlocked
            return (
              <li key={clue.id} className={css.row}>
                <div>
                  <p>{name}</p>
                  <p className={stack.muted}>{recipientsText(clue.recipients, characters) + (isOpen ? ', sbloccato' : '')}</p>
                </div>
                <Button
                  small
                  look={isOpen ? 'outline' : 'solid'}
                  aria-label={`${isOpen ? 'Ritira' : 'Sblocca'} ${name}`}
                  disabled={busy}
                  onClick={() => void run({ type: isOpen ? 'clue.withdraw' : 'clue.unlock', id: clue.id })}
                >
                  {isOpen ? 'Ritira' : 'Sblocca'}
                </Button>
              </li>
            )
          })}
        </ul>
      </section>
    )

  return (
    <div className={stack.stack}>
      <ErrorText>{error}</ErrorText>
      {list('Indizi di questo atto', clues.filter(isCurrent))}
      {list('Altri indizi', clues.filter((clue) => !isCurrent(clue)))}
      {clues.length === 0 && <p className={stack.muted}>Non hai ancora scritto indizi. Aggiungili dalla sezione Storia.</p>}
    </div>
  )
}
