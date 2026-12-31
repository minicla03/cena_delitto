import type { Character } from '../shared/story'
import type { Result } from './result'
import { createRoom, type Actor, type Ctx, type Player, type Room } from './room'

export const NOW = 1_000_000
export const admin: Actor = { role: 'admin' }
export const as = (playerId: string): Actor => ({ role: 'player', playerId })

export function ctx(now = NOW): Ctx {
  let n = 0
  return { now, newId: () => `id${++n}` }
}

const character = (id: string, guilty = false): Character => ({
  id,
  name: id,
  publicInfo: `pubblico-${id}`,
  secrets: `segreto-${id}`,
  goal: `obiettivo-${id}`,
  costume: `costume-${id}`,
  accusable: true,
  guilty,
})

const player = (id: string, characterId: string | null): Player => ({
  id,
  name: id,
  characterId,
  rejoinCode: `codice-${id}`,
  tokenHashes: [`hash-${id}`],
})

/** Conte/Anna, Cuoca/Bruno (colpevole), Medico/Carla. */
export function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    ...createRoom('ABC234', 'hash-admin', NOW),
    story: {
      title: 'titolo',
      intro: 'introduzione',
      characters: [character('conte'), character('cuoca', true), character('medico')],
      acts: [
        { id: 'a1', title: 'titolo-a1', text: 'testo-a1' },
        { id: 'a2', title: 'titolo-a2', text: 'testo-a2' },
      ],
      clues: [
        { id: 'c1', title: 'titolo-c1', text: 'testo-c1', actId: 'a1', recipients: 'all' },
        { id: 'c2', title: 'titolo-c2', text: 'testo-c2', actId: 'a2', recipients: ['medico'] },
      ],
      solution: 'soluzione-finale',
    },
    players: [player('anna', 'conte'), player('bruno', 'cuoca'), player('carla', 'medico')],
    ...overrides,
  }
}

export const running = (overrides: Partial<Room> = {}): Room =>
  makeRoom({ phase: 'running', distributed: true, currentActId: 'a1', ...overrides })

export function must(result: Result): Room {
  if (!result.ok) throw new Error(`atteso successo, ricevuto ${result.error}`)
  return result.room
}

export const errorOf = (result: Result): string | null => (result.ok ? null : result.error)
