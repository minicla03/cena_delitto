import type { Act } from '../../../../shared/story'
import { Heading } from '../../atoms/Heading/Heading'
import { Paper } from '../../atoms/Paper/Paper'
import { Prose } from '../../atoms/Prose/Prose'
import stack from '../stack.module.css'

interface Props {
  title: string
  intro: string
  /** Gli atti già cominciati, dal primo. */
  acts: Act[]
}

/** L'atto in corso sta in cima, poi quelli passati e l'introduzione. */
export function StoryFeed({ title, intro, acts }: Props) {
  return (
    <div className={stack.stack}>
      <Heading level={1} size="large">{title || 'Cena con delitto'}</Heading>
      {!intro && acts.length === 0 && <p className={stack.muted}>Il regista sta preparando la serata.</p>}
      {acts.toReversed().map((act) => (
        <Paper key={act.id} as="article">
          <Heading size="small">{act.title || 'Senza titolo'}</Heading>
          <Prose>{act.text}</Prose>
        </Paper>
      ))}
      {intro && (
        <Paper as="article">
          <Heading size="small" onPaper>Prologo</Heading>
          <Prose>{intro}</Prose>
        </Paper>
      )}
    </div>
  )
}
