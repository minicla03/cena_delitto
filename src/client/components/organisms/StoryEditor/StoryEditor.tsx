import { useCallback, useMemo, useState } from 'react'
import type { StoryCommand } from '../../../../shared/protocol'
import type { Act, Character, Clue, Story } from '../../../../shared/story'
import { useSubmit } from '../../../hooks/useSubmit'
import { Button } from '../../atoms/Button/Button'
import { Heading } from '../../atoms/Heading/Heading'
import { Disclosure } from '../../molecules/Disclosure/Disclosure'
import { ErrorText } from '../../molecules/ErrorText/ErrorText'
import { ActEditor } from '../ActEditor/ActEditor'
import { CharacterEditor } from '../CharacterEditor/CharacterEditor'
import { ClueEditor } from '../ClueEditor/ClueEditor'
import { StoryBasicsEditor } from '../StoryBasicsEditor/StoryBasicsEditor'
import { recipientsText } from '../recipients-text'
import stack from '../stack.module.css'
import { newId } from './new-id'

interface Props {
  story: Story
  onCommand(command: StoryCommand): Promise<void>
}

export function StoryEditor({ story, onCommand }: Props) {
  const { title, intro, solution, characters, acts, clues } = story
  const [added, setAdded] = useState<string | null>(null)
  const { run: add, busy, error } = useSubmit(
    useCallback(
      async (command: StoryCommand, id: string) => {
        await onCommand(command)
        setAdded(id)
      },
      [onCommand],
    ),
  )

  const basics = useMemo(() => ({ title, intro, solution }), [title, intro, solution])
  const saveBasics = useCallback((value: typeof basics) => onCommand({ type: 'story.basics', ...value }), [onCommand])
  const saveCharacter = useCallback((character: Character) => onCommand({ type: 'character.save', character }), [onCommand])
  const saveAct = useCallback((act: Act) => onCommand({ type: 'act.save', act }), [onCommand])
  const saveClue = useCallback((clue: Clue) => onCommand({ type: 'clue.save', clue }), [onCommand])

  const addCharacter = () => {
    const id = newId()
    const character = { id, name: '', publicInfo: '', secrets: '', goal: '', costume: '', accusable: true, guilty: false }
    void add({ type: 'character.save', character }, id)
  }
  const addAct = () => {
    const id = newId()
    void add({ type: 'act.save', act: { id, title: '', text: '' } }, id)
  }
  const addClue = () => {
    const id = newId()
    void add({ type: 'clue.save', clue: { id, title: '', text: '', actId: null, recipients: 'all' } }, id)
  }

  return (
    <div className={stack.sections}>
      <section className={stack.stack}>
        <Heading level={1}>La storia</Heading>
        <p className={stack.muted}>Si salva da sola mentre scrivi.</p>
        <StoryBasicsEditor basics={basics} onSave={saveBasics} />
        <ErrorText>{error}</ErrorText>
      </section>

      <section className={stack.stack}>
        <Heading size="small">Personaggi</Heading>
        {characters.map((character) => (
          <Disclosure
            key={character.id}
            title={character.name || 'Senza nome'}
            hint={[character.guilty && 'colpevole', !character.accusable && 'non accusabile'].filter(Boolean).join(', ')}
            startOpen={character.id === added}
          >
            <CharacterEditor
              character={character}
              onSave={saveCharacter}
              onRemove={() => onCommand({ type: 'character.remove', id: character.id })}
            />
          </Disclosure>
        ))}
        <Button look="outline" disabled={busy} onClick={addCharacter}>Aggiungi personaggio</Button>
      </section>

      <section className={stack.stack}>
        <Heading size="small">Atti</Heading>
        <p className={stack.muted}>Le parti della serata, nell’ordine in cui le farai cominciare.</p>
        {acts.map((act, index) => (
          <Disclosure key={act.id} title={act.title || 'Senza titolo'} startOpen={act.id === added}>
            <ActEditor
              act={act}
              index={index}
              count={acts.length}
              onSave={saveAct}
              onMove={(toIndex) => onCommand({ type: 'act.move', id: act.id, toIndex })}
              onRemove={() => onCommand({ type: 'act.remove', id: act.id })}
            />
          </Disclosure>
        ))}
        <Button look="outline" disabled={busy} onClick={addAct}>Aggiungi atto</Button>
      </section>

      <section className={stack.stack}>
        <Heading size="small">Indizi</Heading>
        <p className={stack.muted}>Arrivano ai giocatori solo quando li sblocchi dalla Regia.</p>
        {clues.map((clue) => (
          <Disclosure
            key={clue.id}
            title={clue.title || 'Senza titolo'}
            hint={recipientsText(clue.recipients, characters)}
            startOpen={clue.id === added}
          >
            <ClueEditor
              clue={clue}
              characters={characters}
              acts={acts}
              onSave={saveClue}
              onRemove={() => onCommand({ type: 'clue.remove', id: clue.id })}
            />
          </Disclosure>
        ))}
        <Button look="outline" disabled={busy} onClick={addClue}>Aggiungi indizio</Button>
      </section>
    </div>
  )
}
