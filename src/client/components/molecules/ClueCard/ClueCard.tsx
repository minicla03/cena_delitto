import { Heading } from '../../atoms/Heading/Heading'
import { Paper } from '../../atoms/Paper/Paper'
import { Prose } from '../../atoms/Prose/Prose'
import css from './ClueCard.module.css'

interface Props {
  title: string
  text: string
  tag: string
  tilt: 'left' | 'right'
}

export function ClueCard({ title, text, tag, tilt }: Props) {
  return (
    <Paper as="article" tilt={tilt}>
      <p className={css.tag}>{tag}</p>
      <Heading level={3} size="small">{title || 'Senza titolo'}</Heading>
      <Prose>{text}</Prose>
    </Paper>
  )
}
