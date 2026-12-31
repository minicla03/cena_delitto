import { LIMITS } from '../shared/story'
import { fail, ok, type Result } from './result'
import type { Activity, Player, Room } from './room'

export interface Candidate {
  id: string
  name: string
  rejoinCode: string
  tokenHash: string
}

export function addPlayer(room: Room, candidate: Candidate): Result {
  if (room.phase === 'concluded') return fail('wrong_phase')
  const name = candidate.name.trim().replace(/\s+/g, ' ')
  if (!name || name.length > LIMITS.playerName) return fail('invalid')
  if (room.players.some((player) => sameName(player.name, name))) return fail('name_taken')
  if (room.players.length >= LIMITS.players) return fail('room_full')

  const { id, rejoinCode, tokenHash } = candidate
  const player: Player = { id, name, characterId: null, rejoinCode, tokenHashes: [tokenHash] }
  return ok({ ...room, players: [...room.players, player] })
}

/** Ogni personaggio ha al massimo un interprete: assegnarlo lo toglie a chi lo aveva. */
export function assignCharacter(room: Room, playerId: string, characterId: string | null): Result {
  if (room.phase === 'concluded') return fail('wrong_phase')
  if (!room.players.some((player) => player.id === playerId)) return fail('not_found')
  if (characterId !== null && !room.story.characters.some((character) => character.id === characterId))
    return fail('not_found')

  const players = room.players.map((player) => {
    if (player.id === playerId) return { ...player, characterId }
    return characterId !== null && player.characterId === characterId ? { ...player, characterId: null } : player
  })
  const changed = players.filter((player, i) => player.characterId !== room.players[i]?.characterId).map((p) => p.id)
  const requester = players.find((player) => player.id === room.voteRequest?.playerId)

  return ok({
    ...room,
    players,
    voteRequest: requester?.characterId ? room.voteRequest : null,
    activity: withoutChoices(room.activity, changed),
  })
}

export function removePlayer(room: Room, playerId: string): Result {
  if (!room.players.some((player) => player.id === playerId)) return fail('not_found')
  return ok({
    ...room,
    players: room.players.filter((player) => player.id !== playerId),
    voteRequest: room.voteRequest?.playerId === playerId ? null : room.voteRequest,
    cooldowns: omit(room.cooldowns, [playerId]),
    activity: withoutChoices(room.activity, [playerId]),
  })
}

const sameName = (a: string, b: string) => a.toLocaleLowerCase('it') === b.toLocaleLowerCase('it')

/** Chi esce o cambia personaggio perde il voto o l'accusa già dati. */
function withoutChoices(activity: Activity | null, playerIds: string[]): Activity | null {
  if (activity?.kind === 'vote') return { ...activity, ballots: omit(activity.ballots, playerIds) }
  if (activity?.kind === 'accusation') return { ...activity, entries: omit(activity.entries, playerIds) }
  return activity
}

function omit<T>(record: Record<string, T>, keys: string[]): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([key]) => !keys.includes(key)))
}
