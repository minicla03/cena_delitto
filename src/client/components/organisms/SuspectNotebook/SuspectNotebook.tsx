import { useCallback } from 'react'
import type { PublicCharacter } from '../../../../shared/views'
import { useDraft } from '../../../hooks/useDraft'
import { Heading } from '../../atoms/Heading/Heading'
import { Prose } from '../../atoms/Prose/Prose'
import { TextArea } from '../../atoms/TextArea/TextArea'
import stack from '../stack.module.css'
import css from './SuspectNotebook.module.css'

interface Props {
  characters: PublicCharacter[]
  notes: Record<string, string>
  onNote(characterId: string, text: string): void
}

export function SuspectNotebook({ characters, notes, onNote }: Props) {
  return (
    <div className={stack.stack}>
      <Heading level={1} size="large">Sospettati</Heading>
      <p className={stack.muted}>Gli appunti li leggi solo tu.</p>
      {characters.map((character) => (
        <Suspect key={character.id} character={character} note={notes[character.id] ?? ''} onNote={onNote} />
      ))}
    </div>
  )
}

interface SuspectProps {
  character: PublicCharacter
  note: string
  onNote: Props['onNote']
}

function Suspect({ character, note, onNote }: SuspectProps) {
  const name = character.name || 'Senza nome'
  const save = useCallback(async (text: string) => onNote(character.id, text), [character.id, onNote])
  const draft = useDraft(note, save)
  return (
    <article className={css.suspect}>
      <div>
        <Heading size="small">{name}</Heading>
        {character.playerName && <p className={stack.muted}>interpretato da {character.playerName}</p>}
      </div>
      {character.publicInfo && <Prose>{character.publicInfo}</Prose>}
      <TextArea label={`I tuoi appunti su ${name}`} value={draft.value} onChange={draft.change} onBlur={draft.flush} maxLength={2000} />
    </article>
  )
}
