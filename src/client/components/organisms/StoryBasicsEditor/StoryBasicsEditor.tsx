import type { Story } from '../../../../shared/story'
import { useDraft } from '../../../hooks/useDraft'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { TextField } from '../../atoms/TextField/TextField'
import { SaveStatus } from '../../molecules/SaveStatus/SaveStatus'
import stack from '../stack.module.css'

type Basics = Pick<Story, 'title' | 'intro' | 'solution'>

interface Props {
  basics: Basics
  onSave(basics: Basics): Promise<void>
}

export function StoryBasicsEditor({ basics, onSave }: Props) {
  const { value, change, status } = useDraft(basics, onSave)
  const set = (changes: Partial<Basics>) => change({ ...value, ...changes })
  return (
    <div className={stack.stack}>
      <TextField label="Titolo della serata" value={value.title} onChange={(title) => set({ title })} maxLength={120} />
      <TextArea
        label="Introduzione"
        hint="La leggono tutti appena entrano, anche giorni prima."
        value={value.intro}
        onChange={(intro) => set({ intro })}
        maxLength={10_000}
      />
      <TextArea
        label="Soluzione"
        hint="Resta segreta finché non la riveli tu."
        value={value.solution}
        onChange={(solution) => set({ solution })}
        maxLength={10_000}
      />
      <SaveStatus status={status} />
    </div>
  )
}
