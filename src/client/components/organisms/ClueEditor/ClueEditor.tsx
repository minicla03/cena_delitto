import type { Clue } from '../../../../shared/story'
import { useDraft } from '../../../hooks/useDraft'
import { Select } from '../../atoms/Select/Select'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { TextField } from '../../atoms/TextField/TextField'
import { Toggle } from '../../atoms/Toggle/Toggle'
import { ChoiceList } from '../../molecules/ChoiceList/ChoiceList'
import { FieldGroup } from '../../molecules/FieldGroup/FieldGroup'
import { RemoveButton } from '../../molecules/RemoveButton/RemoveButton'
import { SaveStatus } from '../../molecules/SaveStatus/SaveStatus'
import stack from '../stack.module.css'

interface Props {
  clue: Clue
  characters: { id: string; name: string }[]
  acts: { id: string; title: string }[]
  onSave(clue: Clue): Promise<void>
  onRemove(): Promise<void>
}

export function ClueEditor({ clue, characters, acts, onSave, onRemove }: Props) {
  const { value, change, discard, status } = useDraft(clue, onSave)
  const set = (changes: Partial<Clue>) => change({ ...value, ...changes })
  const chosen = value.recipients === 'all' ? [] : value.recipients
  const remove = () => {
    discard()
    return onRemove()
  }

  return (
    <div className={stack.stack}>
      <TextField label="Titolo" value={value.title} onChange={(title) => set({ title })} maxLength={120} />
      <TextArea label="Testo" value={value.text} onChange={(text) => set({ text })} maxLength={10_000} />
      <Select
        label="Atto"
        value={value.actId ?? ''}
        options={[{ value: '', label: 'Nessun atto' }, ...acts.map((act) => ({ value: act.id, label: act.title || 'Senza titolo' }))]}
        onChange={(id) => set({ actId: id || null })}
      />
      <FieldGroup title="Chi lo riceve">
        <ChoiceList
          legend="Chi lo riceve"
          value={value.recipients === 'all' ? 'all' : 'some'}
          options={[
            { value: 'all', label: 'Tutti' },
            { value: 'some', label: 'Solo alcuni personaggi' },
          ]}
          onChange={(choice) => set({ recipients: choice === 'all' ? 'all' : [] })}
        />
        {value.recipients !== 'all' && (
          <div>
            {characters.map((character) => (
              <Toggle
                key={character.id}
                look="checkbox"
                label={character.name || 'Senza nome'}
                checked={chosen.includes(character.id)}
                onChange={(on) => set({ recipients: on ? [...chosen, character.id] : chosen.filter((id) => id !== character.id) })}
              />
            ))}
            {chosen.length === 0 && <p>Scegli almeno un personaggio, o non lo riceverà nessuno.</p>}
          </div>
        )}
      </FieldGroup>
      <SaveStatus status={status} />
      <RemoveButton label="Elimina indizio" name={value.title || 'Senza titolo'} onRemove={remove} />
    </div>
  )
}
