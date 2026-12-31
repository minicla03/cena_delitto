import { commandSchema } from '../shared/protocol'
import type { StoryCommand } from '../shared/protocol'
import { editStory } from './story'
import { errorOf, makeRoom, must, running } from './test-support'

const act = (id: string) => ({ id, title: 'nuovo', text: '' })

describe('modifica della storia', () => {
  it('salva un elemento nuovo in coda e uno esistente al suo posto', () => {
    const room = must(editStory(makeRoom(), { type: 'act.save', act: act('a3') }))
    expect(room.story.acts.map((a) => a.id)).toEqual(['a1', 'a2', 'a3'])
    const again = must(editStory(room, { type: 'act.save', act: act('a1') }))
    expect(again.story.acts.map((a) => a.title)).toEqual(['nuovo', 'titolo-a2', 'nuovo'])
  })

  it('salva i testi generali', () => {
    const room = must(editStory(makeRoom(), { type: 'story.basics', title: 'T', intro: 'I', solution: 'S' }))
    expect(room.story).toMatchObject({ title: 'T', intro: 'I', solution: 'S' })
    expect(room.story.characters).toHaveLength(3)
  })

  it('togliere un personaggio libera il giocatore e lo toglie dai destinatari degli indizi', () => {
    const room = must(editStory(makeRoom(), { type: 'character.remove', id: 'medico' }))
    expect(room.players.find((p) => p.id === 'carla')?.characterId).toBeNull()
    expect(room.story.clues.find((c) => c.id === 'c2')?.recipients).toEqual([])
    expect(room.story.clues.find((c) => c.id === 'c1')?.recipients).toBe('all')
  })

  it("non toglie un personaggio durante un'attività", () => {
    const room = running({ activity: { kind: 'vote', endsAt: 1, duration: 60, ballots: {} } })
    expect(errorOf(editStory(room, { type: 'character.remove', id: 'conte' }))).toBe('busy')
  })

  it('togliere un atto lascia i suoi indizi senza atto', () => {
    const room = must(editStory(makeRoom(), { type: 'act.remove', id: 'a2' }))
    expect(room.story.clues.find((c) => c.id === 'c2')?.actId).toBeNull()
  })

  it('sposta un atto', () => {
    const room = must(editStory(makeRoom(), { type: 'act.move', id: 'a2', toIndex: 0 }))
    expect(room.story.acts.map((a) => a.id)).toEqual(['a2', 'a1'])
  })

  it("in gioco non sposta né toglie l'atto corrente o quelli passati", () => {
    const room = running()
    expect(errorOf(editStory(room, { type: 'act.remove', id: 'a1' }))).toBe('wrong_phase')
    expect(errorOf(editStory(room, { type: 'act.move', id: 'a2', toIndex: 0 }))).toBe('wrong_phase')
    expect(must(editStory(room, { type: 'act.remove', id: 'a2' })).story.acts).toHaveLength(1)
  })

  it('togliere un indizio ne cancella lo sblocco', () => {
    const room = must(editStory(running({ unlocked: { c1: 5 } }), { type: 'clue.remove', id: 'c1' }))
    expect(room.unlocked).toEqual({})
    expect(room.story.clues.map((c) => c.id)).toEqual(['c2'])
  })

  it('segnala un elemento inesistente', () => {
    const commands: StoryCommand[] = [
      { type: 'character.remove', id: 'x' },
      { type: 'act.remove', id: 'x' },
      { type: 'act.move', id: 'x', toIndex: 0 },
      { type: 'clue.remove', id: 'x' },
    ]
    for (const command of commands) expect(errorOf(editStory(makeRoom(), command))).toBe('not_found')
  })

  it('rifiuta una storia oltre 500 KB, contando i byte e non le lettere', () => {
    let result = editStory(makeRoom(), { type: 'act.save', act: act('z') })
    for (let i = 0; i < 30 && result.ok; i++) {
      result = editStory(result.room, { type: 'act.save', act: { id: `g${i}`, title: '', text: 'è'.repeat(10_000) } })
    }
    expect(errorOf(result)).toBe('too_large')
  })

  it('in fase conclusa la storia non si modifica', () => {
    expect(errorOf(editStory(makeRoom({ phase: 'concluded' }), { type: 'act.save', act: act('a3') }))).toBe('wrong_phase')
  })
})

describe('importazione della storia', () => {
  const story = { ...makeRoom().story, title: 'altra storia' }

  it('sostituisce la storia e azzera assegnazioni e distribuzione', () => {
    const room = must(editStory(makeRoom({ distributed: true }), { type: 'story.import', story }))
    expect(room.story).toEqual(story)
    expect(room.players.map((p) => p.characterId)).toEqual([null, null, null])
    expect(room.distributed).toBe(false)
  })

  it('è possibile solo in preparazione', () => {
    for (const room of [running(), makeRoom({ phase: 'concluded' })])
      expect(errorOf(editStory(room, { type: 'story.import', story }))).toBe('wrong_phase')
  })

  it('rispetta il limite di 500 KB', () => {
    const acts = Array.from({ length: 60 }, (_, i) => ({ id: `g${i}`, title: '', text: 'a'.repeat(10_000) }))
    expect(errorOf(editStory(makeRoom(), { type: 'story.import', story: { ...story, acts } }))).toBe('too_large')
  })
})

describe('commandSchema', () => {
  const save = (name: string) => ({
    type: 'character.save',
    character: { ...makeRoom().story.characters[0], name },
  })

  it('rifiuta un nome oltre 120 caratteri', () => {
    expect(commandSchema.safeParse(save('a'.repeat(120))).success).toBe(true)
    expect(commandSchema.safeParse(save('a'.repeat(121))).success).toBe(false)
  })

  it('rifiuta un comando sconosciuto', () => {
    expect(commandSchema.safeParse({ type: 'boh' }).success).toBe(false)
  })
})
