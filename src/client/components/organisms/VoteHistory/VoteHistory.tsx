import type { VoteResult } from '../../../../shared/protocol'
import { Heading } from '../../atoms/Heading/Heading'
import { VoteTally } from '../VoteTally/VoteTally'
import stack from '../stack.module.css'

const time = new Intl.DateTimeFormat('it', { hour: '2-digit', minute: '2-digit' })

export function VoteHistory({ votes }: { votes: VoteResult[] }) {
  if (votes.length === 0) return null
  return (
    <section className={stack.stack}>
      <Heading size="small">Votazioni passate</Heading>
      {votes.toReversed().map((vote) => (
        <div key={vote.id} className={stack.tight}>
          <p className={stack.muted}>Alle {time.format(vote.closedAt)}</p>
          <VoteTally result={vote} />
        </div>
      ))}
    </section>
  )
}
