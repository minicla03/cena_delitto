import { assignCharacter, removePlayer } from './roster'
import { admin, as, ctx, errorOf, must, NOW, running } from './test-support'
import { expireVote, settleVote, vote } from './vote'
import type { Room } from './room'

const start = (room: Room = running()) => must(vote(room, admin, { type: 'vote.start' }, ctx()))
const cast = (room: Room, who: string, characterId: string, now = NOW) =>
  settleVote(must(vote(room, as(who), { type: 'vote.cast', characterId }, ctx(now))), ctx(now))
/** Tre voti che fanno chiudere la votazione. */
const castAll = (anna: string, bruno: string, carla: string) =>
  cast(cast(cast(start(), 'anna', anna), 'bruno', bruno), 'carla', carla)

const withoutCharacter = (id: string) => must(assignCharacter(running(), id, null))

describe('richiesta di votazione', () => {
  it('una sola richiesta in attesa', () => {
    const room = must(vote(running(), as('anna'), { type: 'vote.request' }, ctx()))
    expect(room.voteRequest).toEqual({ playerId: 'anna', at: NOW })
    expect(errorOf(vote(room, as('bruno'), { type: 'vote.request' }, ctx()))).toBe('request_pending')
  })

  it('chi non ha un personaggio non può chiedere né votare', () => {
    const room = withoutCharacter('anna')
    expect(errorOf(vote(room, as('anna'), { type: 'vote.request' }, ctx()))).toBe('no_character')
    expect(errorOf(vote(start(room), as('anna'), { type: 'vote.cast', characterId: 'cuoca' }, ctx()))).toBe('no_character')
  })

  it('dopo un rifiuto si può richiedere solo passati 120 secondi', () => {
    const asked = must(vote(running(), as('anna'), { type: 'vote.request' }, ctx()))
    const ignored = must(vote(asked, admin, { type: 'vote.ignore' }, ctx()))
    expect(ignored.voteRequest).toBeNull()
    expect(errorOf(vote(ignored, as('anna'), { type: 'vote.request' }, ctx(NOW + 119_000)))).toBe('cooldown')
    expect(vote(ignored, as('anna'), { type: 'vote.request' }, ctx(NOW + 120_000)).ok).toBe(true)
    expect(vote(ignored, as('bruno'), { type: 'vote.request' }, ctx()).ok).toBe(true)
  })

  it('avviare il voto consuma la richiesta', () => {
    const asked = must(vote(running(), as('anna'), { type: 'vote.request' }, ctx()))
    expect(start(asked)).toMatchObject({ voteRequest: null, activity: { kind: 'vote', endsAt: NOW + 60_000, duration: 60 } })
  })

  it("l'admin avvia anche senza richiesta, ma non due attività insieme", () => {
    const room = start()
    expect(errorOf(vote(room, admin, { type: 'vote.start' }, ctx()))).toBe('busy')
    expect(errorOf(vote(room, as('anna'), { type: 'vote.request' }, ctx()))).toBe('busy')
  })

  it('fuori dal gioco in corso non si chiede e non si avvia', () => {
    const room = running({ phase: 'preparation' })
    expect(errorOf(vote(room, as('anna'), { type: 'vote.request' }, ctx()))).toBe('wrong_phase')
    expect(errorOf(vote(room, admin, { type: 'vote.start' }, ctx()))).toBe('wrong_phase')
  })

  it('non si avvia un voto se nessuno può votare', () => {
    const room = running({ players: [] })
    expect(errorOf(vote(room, admin, { type: 'vote.start' }, ctx()))).toBe('no_character')
  })
})

describe('voto', () => {
  it('non si vota per sé né per chi non è accusabile', () => {
    const base = running()
    const story = { ...base.story, characters: base.story.characters.map((c) => (c.id === 'medico' ? { ...c, accusable: false } : c)) }
    const room = start({ ...base, story })
    for (const characterId of ['conte', 'medico', 'x'])
      expect(errorOf(vote(room, as('anna'), { type: 'vote.cast', characterId }, ctx()))).toBe('invalid')
  })

  it("si può cambiare voto e conta solo l'ultimo", () => {
    let room = cast(cast(start(), 'anna', 'cuoca'), 'anna', 'medico')
    room = cast(cast(room, 'bruno', 'medico'), 'carla', 'conte')
    expect(room.pastVotes[0]?.tally).toEqual([
      { characterId: 'conte', name: 'conte', votes: 1 },
      { characterId: 'cuoca', name: 'cuoca', votes: 0 },
      { characterId: 'medico', name: 'medico', votes: 2 },
    ])
  })

  it('si chiude quando hanno votato tutti quelli con personaggio', () => {
    let room = cast(start(withoutCharacter('carla')), 'anna', 'cuoca')
    expect(room.activity?.kind).toBe('vote')
    room = cast(room, 'bruno', 'conte')
    expect(room.pastVotes).toHaveLength(1)
    expect(room.activity?.kind).toBe('defense')
  })

  it('allo scadere chi non ha votato è astenuto', () => {
    const room = cast(start(), 'anna', 'cuoca')
    expect(expireVote(room, ctx(NOW + 59_999))).toBe(room)
    const closed = expireVote(room, ctx(NOW + 60_000))
    expect(closed.pastVotes[0]).toMatchObject({ abstained: 2, topIds: ['cuoca'], closedAt: NOW + 60_000 })
  })

  it('un voto a endsAt o dopo è rifiutato', () => {
    const command = { type: 'vote.cast', characterId: 'cuoca' } as const
    expect(vote(start(), as('anna'), command, ctx(NOW + 59_999)).ok).toBe(true)
    expect(errorOf(vote(start(), as('anna'), command, ctx(NOW + 60_000)))).toBe('closed')
    expect(errorOf(vote(running(), as('anna'), command, ctx()))).toBe('closed')
  })

  it('un giocatore rimosso perde il voto e gli altri completi chiudono la votazione', () => {
    let room = cast(cast(start(), 'anna', 'cuoca'), 'bruno', 'conte')
    room = settleVote(must(removePlayer(room, 'carla')), ctx())
    expect(room.pastVotes[0]?.abstained).toBe(0)
    const other = settleVote(must(removePlayer(cast(start(), 'anna', 'cuoca'), 'anna')), ctx())
    expect(other.activity).toMatchObject({ kind: 'vote', ballots: {} })
  })

  it('un giocatore riassegnato perde il voto e può rivotare', () => {
    const room = must(assignCharacter(cast(start(), 'anna', 'cuoca'), 'anna', 'medico'))
    expect(room.activity).toMatchObject({ ballots: {} })
    expect(vote(room, as('anna'), { type: 'vote.cast', characterId: 'cuoca' }, ctx()).ok).toBe(true)
  })

  it('annullare un voto non lascia risultati', () => {
    const room = must(vote(cast(start(), 'anna', 'cuoca'), admin, { type: 'activity.cancel' }, ctx()))
    expect(room).toMatchObject({ activity: null, pastVotes: [] })
  })
})

describe('difesa', () => {
  it('in parità si difendono tutti i più votati, uno alla volta', () => {
    const room = expireVote(cast(cast(start(), 'anna', 'cuoca'), 'bruno', 'conte'), ctx(NOW + 60_000))
    expect(room.pastVotes[0]?.topIds).toEqual(['conte', 'cuoca'])
    expect(room.activity).toEqual({ kind: 'defense', queue: ['conte', 'cuoca'], endsAt: null, duration: 60 })

    const first = must(vote(room, admin, { type: 'defense.start' }, ctx()))
    expect(first.activity).toMatchObject({ endsAt: NOW + 60_000 })
    const second = must(vote(first, admin, { type: 'defense.end' }, ctx()))
    expect(second.activity).toMatchObject({ queue: ['cuoca'], endsAt: null })
  })

  it('una difesa scaduta passa al successivo in attesa dell’admin, poi finisce', () => {
    const defense = (queue: string[]) => running({ activity: { kind: 'defense', queue, endsAt: NOW, duration: 60 } })
    expect(expireVote(defense(['conte', 'cuoca']), ctx()).activity).toMatchObject({ queue: ['cuoca'], endsAt: null })
    expect(expireVote(defense(['conte']), ctx()).activity).toBeNull()
  })

  it('saltare la difesa chiude tutto', () => {
    const room = castAll('cuoca', 'conte', 'conte')
    expect(must(vote(room, admin, { type: 'defense.skip' }, ctx())).activity).toBeNull()
  })

  it('senza voti non c’è difesa', () => {
    const room = expireVote(start(), ctx(NOW + 60_000))
    expect(room.activity).toBeNull()
    expect(room.pastVotes[0]).toMatchObject({ topIds: [], abstained: 3 })
  })

  it('chi non ha interprete non si difende', () => {
    const room = withoutCharacter('carla')
    const closed = cast(cast(start(room), 'anna', 'medico'), 'bruno', 'medico')
    expect(closed.activity).toBeNull()
    expect(closed.pastVotes[0]?.topIds).toEqual(['medico'])
  })

  it('i comandi di difesa valgono solo durante una difesa', () => {
    for (const type of ['defense.start', 'defense.end', 'defense.skip'] as const)
      expect(errorOf(vote(running(), admin, { type }, ctx()))).toBe('wrong_phase')
  })
})
