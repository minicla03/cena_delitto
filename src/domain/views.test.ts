import { assignCharacter } from './roster'
import { applyCommand } from './apply'
import { admin, as, ctx, makeRoom, must, NOW, running } from './test-support'
import { adminView, playerView } from './views'
import type { Room } from './room'

const seen = (room: Room, who: string) => JSON.stringify(playerView(room, who, NOW))
const online = new Set(['anna'])

describe('vista del giocatore', () => {
  it('prima della distribuzione nessuno vede schede né interpreti', () => {
    const view = playerView(makeRoom(), 'anna', NOW)
    expect(view.me.sheet).toBeNull()
    expect(view.characters.map((c) => c.playerName)).toEqual([null, null, null])
    expect(seen(makeRoom(), 'anna')).not.toMatch(/segreto|obiettivo|costume/)
  })

  it('ognuno vede solo i propri segreti', () => {
    const text = seen(running(), 'anna')
    expect(text).toContain('segreto-conte')
    expect(text).toContain('pubblico-cuoca')
    expect(text).not.toMatch(/(segreto|obiettivo|costume)-(cuoca|medico)/)
    expect(playerView(running(), 'anna', NOW).characters[1]).toEqual({
      id: 'cuoca',
      name: 'cuoca',
      publicInfo: 'pubblico-cuoca',
      accusable: true,
      playerName: 'bruno',
    })
  })

  it('atti futuri e indizi non sbloccati non compaiono, nemmeno come numero', () => {
    const view = playerView(running(), 'carla', NOW)
    expect(view.acts.map((a) => a.id)).toEqual(['a1'])
    expect(view.clues).toEqual([])
    expect(JSON.stringify(view)).not.toMatch(/-a2|-c1|-c2/)
  })

  it('in preparazione non si vedono atti', () => {
    expect(playerView(makeRoom(), 'anna', NOW).acts).toEqual([])
  })

  it('un indizio privato arriva solo ai destinatari, senza elenco destinatari', () => {
    const room = running({ unlocked: { c2: 9 } })
    expect(playerView(room, 'carla', NOW).clues).toEqual([
      { id: 'c2', title: 'titolo-c2', text: 'testo-c2', private: true, unlockedAt: 9 },
    ])
    expect(seen(room, 'anna')).not.toContain('c2')
    expect(seen(room, 'carla')).not.toContain('recipients')
  })

  it('gli indizi sono in ordine di sblocco, dal più recente', () => {
    const view = playerView(running({ unlocked: { c1: 9, c2: 12 } }), 'carla', NOW)
    expect(view.clues.map((c) => c.id)).toEqual(['c2', 'c1'])
  })

  it('un indizio ritirato scompare', () => {
    const open = running({ unlocked: { c1: 9 } })
    const room = must(applyCommand(open, admin, { type: 'clue.withdraw', id: 'c1' }, ctx()))
    expect(seen(room, 'anna')).not.toContain('testo-c1')
  })

  it('chi cambia personaggio perde ciò che spettava al precedente', () => {
    const room = must(assignCharacter(running({ unlocked: { c2: 9 } }), 'anna', 'medico'))
    expect(seen(room, 'anna')).toContain('testo-c2')
    expect(seen(room, 'carla')).not.toMatch(/testo-c2|segreto-medico/)
  })

  it('colpevoli e soluzione compaiono solo a gioco concluso, anche al colpevole', () => {
    for (const who of ['anna', 'bruno']) expect(seen(running(), who)).not.toMatch(/guilty|soluzione-finale/)
    const waiting = running({ activity: { kind: 'awaitingReveal', entries: {} } })
    expect(seen(waiting, 'anna')).not.toMatch(/guilty|soluzione-finale/)
    expect(playerView(running({ phase: 'concluded' }), 'anna', NOW).outcome).toMatchObject({
      solution: 'soluzione-finale',
      guiltyIds: ['cuoca'],
    })
  })

  it('correct è vero indicando uno qualsiasi dei colpevoli', () => {
    const base = running()
    const characters = base.story.characters.map((c) => ({ ...c, guilty: c.id !== 'conte' }))
    const entry = (characterId: string) => ({ characterId, motive: 'm', weapon: 'a', confirmed: true })
    const room = running({
      phase: 'concluded',
      story: { ...base.story, characters },
      accusations: { anna: entry('medico'), bruno: entry('conte'), carla: entry('cuoca') },
    })
    expect(playerView(room, 'anna', NOW).outcome?.accusations).toEqual([
      { playerName: 'anna', characterId: 'medico', motive: 'm', weapon: 'a', correct: true },
      { playerName: 'bruno', characterId: 'conte', motive: 'm', weapon: 'a', correct: false },
      { playerName: 'carla', characterId: 'cuoca', motive: 'm', weapon: 'a', correct: true },
    ])
  })

  it('chi non ha personaggio vede introduzione, atti e indizi comuni, senza poter chiedere voti', () => {
    const room = must(assignCharacter(running({ unlocked: { c1: 9, c2: 9 } }), 'carla', null))
    const view = playerView(room, 'carla', NOW)
    expect(view).toMatchObject({ intro: 'introduzione', request: { state: 'unavailable' } })
    expect(view.me.sheet).toBeNull()
    expect(view.acts).toHaveLength(1)
    expect(view.clues.map((c) => c.id)).toEqual(['c1'])
  })

  it('riporta lo stato della richiesta di voto', () => {
    const state = (room: Room, who = 'anna') => playerView(room, who, NOW).request
    expect(state(running())).toEqual({ state: 'available', until: null })
    expect(state(running({ voteRequest: { playerId: 'bruno', at: 1 } }))).toEqual({ state: 'pending', until: null })
    expect(state(running({ cooldowns: { anna: NOW + 5 } }))).toEqual({ state: 'cooldown', until: NOW + 5 })
    expect(state(running({ cooldowns: { anna: NOW } })).state).toBe('available')
    expect(state(makeRoom()).state).toBe('unavailable')
  })

  it('durante il voto conosce solo la propria scelta e quanti hanno votato', () => {
    let room = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    room = must(applyCommand(room, as('anna'), { type: 'vote.cast', characterId: 'cuoca' }, ctx()))
    expect(playerView(room, 'anna', NOW).activity).toEqual({
      kind: 'vote', endsAt: NOW + 60_000, duration: 60, myChoice: 'cuoca', votesCast: 1, voters: 3,
    })
    expect(playerView(room, 'bruno', NOW).activity).toMatchObject({ myChoice: null, votesCast: 1 })
    expect(seen(room, 'bruno')).not.toContain('ballots')
  })

  it('durante l’accusa vede solo la propria', () => {
    const mine = { characterId: 'cuoca', motive: 'gelosia', weapon: 'veleno', confirmed: false }
    const room = running({ activity: { kind: 'accusation', endsAt: 5, duration: 180, entries: { anna: mine } } })
    expect(playerView(room, 'anna', NOW).activity).toMatchObject({ mine })
    expect(seen(room, 'bruno')).not.toContain('gelosia')
  })
})

describe('vista dell’admin', () => {
  it('durante un voto mostra solo quanti hanno votato', () => {
    let room = must(applyCommand(running(), admin, { type: 'vote.start' }, ctx()))
    room = must(applyCommand(room, as('anna'), { type: 'vote.cast', characterId: 'cuoca' }, ctx()))
    const view = adminView(room, online, NOW)
    expect(view.activity).toEqual({ kind: 'vote', endsAt: NOW + 60_000, duration: 60, characterId: null, done: 1, total: 3 })
    expect(JSON.stringify(view)).not.toMatch(/ballots/)
  })

  it('prima della rivelazione non contiene le accuse, ma quante sono confermate', () => {
    const entry = { characterId: 'cuoca', motive: 'gelosia', weapon: 'veleno', confirmed: true }
    const accusing = running({ activity: { kind: 'accusation', endsAt: 5, duration: 180, entries: { anna: entry, bruno: { ...entry, confirmed: false } } } })
    expect(adminView(accusing, online, NOW).activity).toMatchObject({ done: 1, total: 3 })
    const waiting = running({ activity: { kind: 'awaitingReveal', entries: { anna: entry } } })
    for (const room of [accusing, waiting]) expect(JSON.stringify(adminView(room, online, NOW))).not.toContain('gelosia')
  })

  it('riporta chi è collegato, chi chiede il voto e chi si difende', () => {
    const room = running({
      voteRequest: { playerId: 'bruno', at: 1 },
      activity: { kind: 'defense', queue: ['conte', 'cuoca'], endsAt: null, duration: 60 },
    })
    const view = adminView(room, online, NOW)
    expect(view.players.map((p) => p.online)).toEqual([true, false, false])
    expect(view.requestedBy).toBe('bruno')
    expect(view.activity).toMatchObject({ kind: 'defense', characterId: 'conte' })
  })

  it('nessuna vista contiene credenziali', () => {
    expect(JSON.stringify(adminView(running(), online, NOW))).not.toMatch(/hash/i)
    expect(seen(running(), 'anna')).not.toMatch(/hash|codice-(bruno|carla)/i)
  })
})
