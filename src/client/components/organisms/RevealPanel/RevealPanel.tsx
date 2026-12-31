import type { Outcome } from '../../../../shared/views'
import { Badge } from '../../atoms/Badge/Badge'
import { Heading } from '../../atoms/Heading/Heading'
import { Paper } from '../../atoms/Paper/Paper'
import { Prose } from '../../atoms/Prose/Prose'
import stack from '../stack.module.css'
import css from './RevealPanel.module.css'

interface Props {
  outcome: Outcome
  /** Nome di ogni personaggio. */
  names: Record<string, string>
}

export function RevealPanel({ outcome, names }: Props) {
  const nameOf = (id: string) => names[id] || 'Senza nome'
  const { guiltyIds, solution, accusations } = outcome
  return (
    <div className={stack.stack}>
      {guiltyIds.length > 0 && (
        <header className={css.culprit}>
          <p>{guiltyIds.length === 1 ? 'A colpire è stato' : 'A colpire sono stati'}</p>
          <Heading level={1} size="large">{new Intl.ListFormat('it').format(guiltyIds.map(nameOf))}</Heading>
        </header>
      )}
      <Paper as="section">
        <Heading size="small" onPaper>La verità</Heading>
        <Prose>{solution || 'Il regista la racconterà a voce.'}</Prose>
      </Paper>
      <Heading size="small">Le vostre accuse</Heading>
      {accusations.length === 0 && <p className={stack.muted}>Nessuno ha fatto un’accusa.</p>}
      <ul className={stack.stack}>
        {accusations.map((accusation) => (
          <li key={accusation.playerName} className={css.accusation}>
            <p>
              <strong>{accusation.playerName}</strong> ha accusato {nameOf(accusation.characterId)}{' '}
              {accusation.correct && <Badge>Ha indovinato</Badge>}
            </p>
            {accusation.motive && <Prose>{`Movente: ${accusation.motive}`}</Prose>}
            {accusation.weapon && <Prose>{`Arma: ${accusation.weapon}`}</Prose>}
          </li>
        ))}
      </ul>
    </div>
  )
}
