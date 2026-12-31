import { addPlayer, assignCharacter, removePlayer } from './roster'
import { errorOf, makeRoom, must, NOW, running } from './test-support'
import type { Room } from './room'

const candidate = (name: string, id = 'nuovo') => ({ id, name, rejoinCode: '123456', tokenHash: 'h' })
const characterOf = (room: Room, id: string) => room.players.find((p) => p.id === id)?.characterId

describe('giocatori', () => {
  it('aggiunge un giocatore senza personaggio, col nome ripulito', () => {
    const room = must(addPlayer(makeRoom(), candidate('  Dora   Bianchi ')))
    expect(room.players.at(-1)).toEqual({
      id: 'nuovo',
      name: 'Dora Bianchi',
      characterId: null,
      rejoinCode: '123456',
      tokenHashes: ['h'],
    })
  })

  it('rifiuta nomi uguali ignorando maiuscole e spazi', () => {
    expect(errorOf(addPlayer(makeRoom(), candidate(' ANNA ')))).toBe('name_taken')
  })

  it('rifiuta nomi vuoti o troppo lunghi', () => {
    expect(errorOf(addPlayer(makeRoom(), candidate('   ')))).toBe('invalid')
    expect(errorOf(addPlayer(makeRoom(), candidate('a'.repeat(41))))).toBe('invalid')
  })

  it('rifiuta il trentunesimo giocatore', () => {
    let room = makeRoom({ players: [] })
    for (let i = 0; i < 30; i++) room = must(addPlayer(room, candidate(`g${i}`, `g${i}`)))
    expect(errorOf(addPlayer(room, candidate('ultimo')))).toBe('room_full')
  })

  it('si entra anche a gioco iniziato, ma non a gioco concluso', () => {
    expect(addPlayer(running(), candidate('Dora')).ok).toBe(true)
    expect(errorOf(addPlayer(makeRoom({ phase: 'concluded' }), candidate('Dora')))).toBe('wrong_phase')
  })

  it('assegnare un personaggio occupato libera il precedente interprete', () => {
    const room = must(assignCharacter(makeRoom(), 'anna', 'cuoca'))
    expect(characterOf(room, 'anna')).toBe('cuoca')
    expect(characterOf(room, 'bruno')).toBeNull()
  })

  it('toglie un personaggio a un giocatore', () => {
    expect(characterOf(must(assignCharacter(makeRoom(), 'anna', null)), 'anna')).toBeNull()
  })

  it('rifiuta giocatori e personaggi inesistenti', () => {
    expect(errorOf(assignCharacter(makeRoom(), 'x', 'conte'))).toBe('not_found')
    expect(errorOf(assignCharacter(makeRoom(), 'anna', 'x'))).toBe('not_found')
    expect(errorOf(removePlayer(makeRoom(), 'x'))).toBe('not_found')
  })

  it('a gioco concluso le assegnazioni non cambiano', () => {
    expect(errorOf(assignCharacter(makeRoom({ phase: 'concluded' }), 'anna', null))).toBe('wrong_phase')
  })

  it('rimuovere un giocatore libera il personaggio e la sua richiesta di voto', () => {
    const room = must(removePlayer(running({ voteRequest: { playerId: 'anna', at: NOW }, cooldowns: { anna: 9 } }), 'anna'))
    expect(room.players.map((p) => p.id)).toEqual(['bruno', 'carla'])
    expect(room.voteRequest).toBeNull()
    expect(room.cooldowns).toEqual({})
  })

  it('togliere il personaggio a chi ha chiesto il voto annulla la richiesta', () => {
    const room = must(assignCharacter(running({ voteRequest: { playerId: 'anna', at: NOW } }), 'anna', null))
    expect(room.voteRequest).toBeNull()
  })
})
