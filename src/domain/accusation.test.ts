import { accuse, expireAccusation, settleAccusation } from './accusation'
import { assignCharacter } from './roster'
import { admin, as, ctx, errorOf, must, NOW, running } from './test-support'
import { vote } from './vote'
import type { Room } from './room'

const start = (room: Room = running()) => must(accuse(room, admin, { type: 'accusation.start' }, ctx()))
const submit = (room: Room, who: string, characterId: string, confirmed = true) =>
  settleAccusation(
    must(accuse(room, as(who), { type: 'accusation.submit', characterId, motive: `m-${who}`, weapon: `a-${who}`, confirmed }, ctx())),
  )

describe('accusa finale', () => {
  it('dura il tempo impostato', () => {
    expect(start().activity).toEqual({ kind: 'accusation', endsAt: NOW + 180_000, duration: 180, entries: {} })
  })

  it('non parte durante un’altra attività né fuori dal gioco', () => {
    expect(errorOf(accuse(start(), admin, { type: 'accusation.start' }, ctx()))).toBe('busy')
    expect(errorOf(accuse(running({ phase: 'preparation' }), admin, { type: 'accusation.start' }, ctx()))).toBe('wrong_phase')
  })

  it('si chiude quando tutti quelli con personaggio hanno confermato, poi attende la rivelazione', () => {
    let room = submit(start(must(assignCharacter(running(), 'carla', null))), 'anna', 'cuoca')
    room = submit(room, 'bruno', 'conte', false)
    expect(room.activity?.kind).toBe('accusation')
    room = submit(room, 'bruno', 'medico')
    expect(room.activity?.kind).toBe('awaitingReveal')
  })

  it('allo scadere tiene anche le accuse non confermate', () => {
    const room = submit(start(), 'anna', 'cuoca', false)
    expect(expireAccusation(room, NOW + 179_999)).toBe(room)
    expect(expireAccusation(room, NOW + 180_000).activity).toMatchObject({
      kind: 'awaitingReveal',
      entries: { anna: { characterId: 'cuoca' } },
    })
  })

  it('rifiuta accuse contro sé, tardive o senza personaggio', () => {
    const command = { type: 'accusation.submit', characterId: 'conte', motive: '', weapon: '', confirmed: true } as const
    expect(errorOf(accuse(start(), as('anna'), command, ctx()))).toBe('invalid')
    expect(errorOf(accuse(start(), as('bruno'), command, ctx(NOW + 180_000)))).toBe('closed')
    const free = must(assignCharacter(running(), 'carla', null))
    expect(errorOf(accuse(start(free), as('carla'), command, ctx()))).toBe('no_character')
  })

  it('riassegnare un giocatore fa decadere la sua accusa', () => {
    const room = must(assignCharacter(submit(start(), 'anna', 'cuoca', false), 'anna', null))
    expect(room.activity).toMatchObject({ entries: {} })
  })

  it('si può annullare e rifare prima della rivelazione', () => {
    const waiting = expireAccusation(submit(start(), 'anna', 'cuoca'), NOW + 180_000)
    const cancelled = must(vote(waiting, admin, { type: 'activity.cancel' }, ctx()))
    expect(cancelled.activity).toBeNull()
    expect(start(cancelled).activity).toMatchObject({ entries: {} })
  })

  it('la rivelazione conclude il gioco e conserva le accuse', () => {
    const waiting = expireAccusation(submit(start(), 'anna', 'cuoca'), NOW + 180_000)
    const room = must(accuse(waiting, admin, { type: 'accusation.reveal' }, ctx()))
    expect(room).toMatchObject({
      phase: 'concluded',
      activity: null,
      accusations: { anna: { characterId: 'cuoca', motive: 'm-anna', weapon: 'a-anna' } },
    })
  })

  it('non si rivela prima di aver raccolto le accuse', () => {
    expect(errorOf(accuse(running(), admin, { type: 'accusation.reveal' }, ctx()))).toBe('wrong_phase')
    expect(errorOf(accuse(start(), admin, { type: 'accusation.reveal' }, ctx()))).toBe('wrong_phase')
  })
})
