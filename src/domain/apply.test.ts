import { DEFAULT_SETTINGS } from '../shared/story'
import { PLAYER_COMMANDS, commandSchema, type Command } from '../shared/protocol'
import { applyCommand, expire, nextDeadline } from './apply'
import { admin, as, ctx, errorOf, makeRoom, must, NOW, running } from './test-support'

const base = makeRoom()
const [character] = base.story.characters
const [act] = base.story.acts
const [clue] = base.story.clues

const ADMIN_COMMANDS: Command[] = [
  { type: 'story.basics', title: '', intro: '', solution: '' },
  { type: 'character.save', character: character! },
  { type: 'character.remove', id: 'conte' },
  { type: 'act.save', act: act! },
  { type: 'act.remove', id: 'a1' },
  { type: 'act.move', id: 'a1', toIndex: 0 },
  { type: 'clue.save', clue: clue! },
  { type: 'clue.remove', id: 'c1' },
  { type: 'story.import', story: base.story },
  { type: 'player.assign', playerId: 'anna', characterId: null },
  { type: 'player.remove', playerId: 'anna' },
  { type: 'cast.distribute' },
  { type: 'game.start' },
  { type: 'act.goto', id: 'a2' },
  { type: 'clue.unlock', id: 'c1' },
  { type: 'clue.withdraw', id: 'c1' },
  { type: 'settings.save', settings: DEFAULT_SETTINGS },
  { type: 'blackout.start', text: '' },
  { type: 'blackout.end' },
  { type: 'vote.ignore' },
  { type: 'vote.start' },
  { type: 'defense.start' },
  { type: 'defense.end' },
  { type: 'defense.skip' },
  { type: 'activity.cancel' },
  { type: 'accusation.start' },
  { type: 'accusation.reveal' },
]

describe('applyCommand', () => {
  it('l’elenco dei comandi admin di questo test è completo', () => {
    const all = commandSchema.options.map((option) => option.shape.type.value)
    expect([...ADMIN_COMMANDS.map((c) => c.type), ...PLAYER_COMMANDS].sort()).toEqual([...all].sort())
  })

  it.each(ADMIN_COMMANDS)('un giocatore non può usare $type', (command) => {
    expect(errorOf(applyCommand(running(), as('anna'), command, ctx()))).toBe('not_allowed')
  })

  it("l'admin non può votare, accusare né chiedere il voto", () => {
    const commands: Command[] = [
      { type: 'vote.request' },
      { type: 'vote.cast', characterId: 'cuoca' },
      { type: 'accusation.submit', characterId: 'cuoca', motive: '', weapon: '', confirmed: true },
    ]
    for (const command of commands) expect(errorOf(applyCommand(running(), admin, command, ctx()))).toBe('not_allowed')
  })

  it('un giocatore rimosso non può più agire', () => {
    expect(errorOf(applyCommand(running(), as('fantasma'), { type: 'vote.request' }, ctx()))).toBe('not_allowed')
  })

  it('non modifica la stanza ricevuta', () => {
    const freeze = (value: unknown): void => {
      if (typeof value !== 'object' || value === null) return
      Object.freeze(value)
      Object.values(value).forEach(freeze)
    }
    for (const command of ADMIN_COMMANDS) {
      const room = running()
      freeze(room)
      expect(() => applyCommand(room, admin, command, ctx())).not.toThrow()
    }
  })

  it('chiude il voto quando l’ultimo mancante viene rimosso', () => {
    let room = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    room = must(applyCommand(room, as('anna'), { type: 'vote.cast', characterId: 'cuoca' }, ctx()))
    room = must(applyCommand(room, as('bruno'), { type: 'vote.cast', characterId: 'conte' }, ctx()))
    room = must(applyCommand(room, admin, { type: 'player.remove', playerId: 'carla' }, ctx()))
    expect(room.pastVotes).toHaveLength(1)
  })

  it('registra il momento dell’ultima modifica', () => {
    expect(must(applyCommand(makeRoom(), admin, { type: 'cast.distribute' }, ctx(NOW + 5))).updatedAt).toBe(NOW + 5)
  })
})

describe('scadenze', () => {
  it('riporta la prossima scadenza, o null se nulla è a tempo', () => {
    const vote = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    expect(nextDeadline(vote)).toBe(NOW + 60_000)
    expect(nextDeadline(running())).toBeNull()
    expect(nextDeadline(running({ activity: { kind: 'awaitingReveal', entries: {} } }))).toBeNull()
    expect(nextDeadline(running({ activity: { kind: 'defense', queue: ['conte'], endsAt: null, duration: 60 } }))).toBeNull()
  })

  it('expire chiude voto e accusa e lascia intatto il resto', () => {
    const vote = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    expect(expire(vote, ctx(NOW + 60_000)).pastVotes).toHaveLength(1)
    const accusation = must(applyCommand(running(), admin, { type: 'accusation.start' }, ctx()))
    expect(expire(accusation, ctx(NOW + 180_000)).activity?.kind).toBe('awaitingReveal')
    const idle = running()
    expect(expire(idle, ctx())).toBe(idle)
  })
})
