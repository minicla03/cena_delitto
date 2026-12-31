import type { Character } from '../../../../shared/story'
import { useDraft } from '../../../hooks/useDraft'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { TextField } from '../../atoms/TextField/TextField'
import { Toggle } from '../../atoms/Toggle/Toggle'
import { FieldGroup } from '../../molecules/FieldGroup/FieldGroup'
import { RemoveButton } from '../../molecules/RemoveButton/RemoveButton'
import { SaveStatus } from '../../molecules/SaveStatus/SaveStatus'
import stack from '../stack.module.css'

interface Props {
  character: Character
  onSave(character: Character): Promise<void>
  onRemove(): Promise<void>
}

export function CharacterEditor({ character, onSave, onRemove }: Props) {
  const { value, change, discard, status } = useDraft(character, onSave)
  const set = (changes: Partial<Character>) => change({ ...value, ...changes })
  const remove = () => {
    discard()
    return onRemove()
  }

  return (
    <div className={stack.stack}>
      <FieldGroup title="Lo vedono tutti">
        <TextField label="Nome" value={value.name} onChange={(name) => set({ name })} maxLength={120} />
        <TextArea label="Descrizione pubblica" value={value.publicInfo} onChange={(publicInfo) => set({ publicInfo })} maxLength={10_000} />
      </FieldGroup>
      <FieldGroup title="Lo vede solo chi lo interpreta">
        <TextArea label="Segreti" value={value.secrets} onChange={(secrets) => set({ secrets })} maxLength={10_000} />
        <TextArea label="Obiettivo" value={value.goal} onChange={(goal) => set({ goal })} maxLength={10_000} />
        <TextArea label="Costume" value={value.costume} onChange={(costume) => set({ costume })} maxLength={10_000} />
      </FieldGroup>
      <FieldGroup title="Lo vedi solo tu">
        <Toggle label="Può essere accusato" checked={value.accusable} onChange={(accusable) => set({ accusable })} />
        <Toggle label="È colpevole" checked={value.guilty} onChange={(guilty) => set({ guilty })} />
        {value.guilty && <p className={stack.muted}>L’app non glielo dice: se deve saperlo, scrivilo nei suoi segreti.</p>}
      </FieldGroup>
      <SaveStatus status={status} />
      <RemoveButton label="Elimina personaggio" name={value.name || 'Senza nome'} onRemove={remove} />
    </div>
  )
}
