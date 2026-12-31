import type { Act } from '../../../../shared/story'
import { useDraft } from '../../../hooks/useDraft'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { TextField } from '../../atoms/TextField/TextField'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import { RemoveButton } from '../../molecules/RemoveButton/RemoveButton'
import { SaveStatus } from '../../molecules/SaveStatus/SaveStatus'
import stack from '../stack.module.css'

interface Props {
  act: Act
  index: number
  count: number
  onSave(act: Act): Promise<void>
  onMove(toIndex: number): Promise<void>
  onRemove(): Promise<void>
}

export function ActEditor({ act, index, count, onSave, onMove, onRemove }: Props) {
  const { value, change, discard, status } = useDraft(act, onSave)
  const { run: move, busy, error } = useSubmit(onMove)
  const remove = () => {
    discard()
    return onRemove()
  }

  return (
    <div className={stack.stack}>
      <TextField label="Titolo" value={value.title} onChange={(title) => change({ ...value, title })} maxLength={120} />
      <TextArea
        label="Testo che tutti leggono quando l’atto comincia"
        value={value.text}
        onChange={(text) => change({ ...value, text })}
        maxLength={10_000}
      />
      <SaveStatus status={status} />
      <ErrorText>{error}</ErrorText>
      <div className={stack.bar}>
        <Button look="outline" small disabled={busy || index === 0} onClick={() => void move(index - 1)}>Sposta prima</Button>
        <Button look="outline" small disabled={busy || index === count - 1} onClick={() => void move(index + 1)}>Sposta dopo</Button>
      </div>
      <RemoveButton label="Elimina atto" name={value.title || 'Senza titolo'} onRemove={remove} />
    </div>
  )
}
