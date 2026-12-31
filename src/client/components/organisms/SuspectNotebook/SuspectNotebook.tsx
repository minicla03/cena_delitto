import { useCallback } from 'react'
import { EMPTY_NOTE, FREE_PAGE, type Note, type Notebook, type NoteChange } from '../../../../shared/notebook'
import { LIMITS } from '../../../../shared/story'
import type { PublicCharacter } from '../../../../shared/views'
import { useDraft } from '../../../hooks/useDraft'
import { Heading } from '../../atoms/Heading/Heading'
import { NotebookSheet } from '../../atoms/NotebookSheet/NotebookSheet'
import { Prose } from '../../atoms/Prose/Prose'
import { TextArea } from '../../atoms/TextArea/TextArea'
import { SegmentedPicker } from '../../molecules/SegmentedPicker/SegmentedPicker'
import { MARK_OPTIONS } from '../mark-labels'
import stack from '../stack.module.css'
import css from './SuspectNotebook.module.css'

interface Props {
  characters: PublicCharacter[]
  myCharacterId: string | null
  notes: Notebook
  onNote(characterId: string, change: NoteChange): void
}

export function SuspectNotebook({ characters, myCharacterId, notes, onNote }: Props) {
  return (
    <NotebookSheet>
      <div>
        <Heading level={1} size="large">Taccuino</Heading>
        <p className={stack.muted}>Lo leggi solo tu.</p>
      </div>
      <Page id={FREE_PAGE} label="Le tue ipotesi" note={notes[FREE_PAGE]} onNote={onNote} />
      {characters.map((character) => (
        <Suspect
          key={character.id}
          character={character}
          isMe={character.id === myCharacterId}
          note={notes[character.id]}
          onNote={onNote}
        />
      ))}
    </NotebookSheet>
  )
}

interface SuspectProps {
  character: PublicCharacter
  isMe: boolean
  note: Note | undefined
  onNote: Props['onNote']
}

function Suspect({ character, isMe, note = EMPTY_NOTE, onNote }: SuspectProps) {
  const name = character.name || 'Senza nome'
  const player = character.playerName && `interpretato da ${character.playerName}`
  return (
    <article>
      <div>
        <Heading size="small">{name}</Heading>
        {(isMe || player) && <p className={stack.muted}>{isMe ? 'sei tu' : player}</p>}
      </div>
      {character.publicInfo && <Prose>{character.publicInfo}</Prose>}
      {character.accusable && !isMe && (
        <div className={css.marks}>
          <SegmentedPicker
            label={`Per te ${name} è`}
            options={MARK_OPTIONS}
            value={note.mark}
            onChange={(mark) => onNote(character.id, { mark })}
          />
        </div>
      )}
      <Page id={character.id} label={`I tuoi appunti su ${name}`} note={note} onNote={onNote} />
    </article>
  )
}

interface PageProps {
  id: string
  label: string
  note: Note | undefined
  onNote: Props['onNote']
}

function Page({ id, label, note = EMPTY_NOTE, onNote }: PageProps) {
  const save = useCallback(async (text: string) => onNote(id, { text }), [id, onNote])
  const draft = useDraft(note.text, save)
  return (
    <TextArea
      ruled
      label={label}
      value={draft.value}
      onChange={draft.change}
      onBlur={draft.flush}
      maxLength={LIMITS.note}
      placeholder="Scrivi qui…"
    />
  )
}
