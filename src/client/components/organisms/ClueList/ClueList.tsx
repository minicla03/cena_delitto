import type { SeenClue } from '../../../../shared/views'
import { Heading } from '../../atoms/Heading/Heading'
import { ClueCard } from '../../molecules/ClueCard/ClueCard'
import stack from '../stack.module.css'

interface Props {
  clues: SeenClue[]
  newIds: ReadonlySet<string>
}

export function ClueList({ clues, newIds }: Props) {
  return (
    <div className={stack.stack}>
      <Heading level={1} size="large">Indizi</Heading>
      {clues.length === 0 && <p className={stack.muted}>Ancora nessun indizio. Arriveranno durante la serata.</p>}
      {clues.map((clue, i) => (
        <ClueCard
          key={clue.id}
          title={clue.title}
          text={clue.text}
          tag={tagOf(clue.private, newIds.has(clue.id))}
          tilt={i % 2 === 0 ? 'left' : 'right'}
        />
      ))}
    </div>
  )
}

function tagOf(isPrivate: boolean, isNew: boolean): string {
  if (isNew) return isPrivate ? 'Nuovo, solo per te' : 'Nuovo, per tutti'
  return isPrivate ? 'Solo per te' : 'Per tutti'
}
