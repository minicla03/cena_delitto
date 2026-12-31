import type { VoteResult } from '../../../../shared/protocol'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { VoteTally } from '../VoteTally/VoteTally'
import stack from '../stack.module.css'

interface Props {
  result: VoteResult
  onClose(): void
}

export function VoteResultOverlay({ result, onClose }: Props) {
  return (
    <div className={stack.stack}>
      <Heading level={1} size="large">{titleOf(result)}</Heading>
      <VoteTally result={result} />
      <Button look="onWax" onClick={onClose}>Continua</Button>
    </div>
  )
}

function titleOf({ topIds, tally }: VoteResult): string {
  const names = topIds.map((id) => tally.find((entry) => entry.characterId === id)?.name || 'Senza nome')
  if (names.length === 0) return 'Nessun sospettato'
  if (names.length === 1) return `I sospetti cadono su ${names[0]}`
  return `Parità tra ${new Intl.ListFormat('it').format(names)}`
}
