import type { Command } from '../../../../shared/protocol'
import type { Act } from '../../../../shared/story'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import stack from '../stack.module.css'

interface Props {
  acts: Act[]
  currentActId: string | null
  onCommand(command: Command): Promise<void>
}

export function ActControl({ acts, currentActId, onCommand }: Props) {
  const { run, busy, error } = useSubmit(onCommand)
  const index = acts.findIndex((act) => act.id === currentActId)
  const [previous, current, next] = [acts[index - 1], acts[index], acts[index + 1]]
  const nameOf = (act: Act) => act.title || 'Senza titolo'

  return (
    <section className={stack.stack}>
      <div>
        <p className={stack.muted}>{current ? `Atto ${index + 1} di ${acts.length}` : 'Serata in corso'}</p>
        <Heading level={1}>{current ? nameOf(current) : 'Nessun atto cominciato'}</Heading>
      </div>
      <ErrorText>{error}</ErrorText>
      <div className={stack.bar}>
        {next && <Button disabled={busy} onClick={() => void run({ type: 'act.goto', id: next.id })}>{`Passa a «${nameOf(next)}»`}</Button>}
        {previous && (
          <Button look="outline" disabled={busy} onClick={() => void run({ type: 'act.goto', id: previous.id })}>
            {`Torna a «${nameOf(previous)}»`}
          </Button>
        )}
      </div>
    </section>
  )
}
