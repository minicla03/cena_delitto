import type { VoteResult } from '../../../../shared/protocol'
import { TallyBar } from '../../molecules/TallyBar/TallyBar'
import stack from '../stack.module.css'

/** Quanti voti ha preso ciascuno, dal più votato. Chi ha votato chi non lo sa nessuno. */
export function VoteTally({ result }: { result: VoteResult }) {
  const voted = result.tally.filter((entry) => entry.votes > 0).sort((a, b) => b.votes - a.votes)
  const max = voted[0]?.votes ?? 0
  return (
    <div className={stack.tight}>
      {voted.map((entry) => (
        <TallyBar key={entry.characterId} label={entry.name || 'Senza nome'} votes={entry.votes} max={max} />
      ))}
      {voted.length === 0 && <p>Nessuno ha votato.</p>}
      {voted.length > 0 && result.abstained > 0 && (
        <p>{result.abstained === 1 ? '1 astenuto' : `${result.abstained} astenuti`}</p>
      )}
    </div>
  )
}
