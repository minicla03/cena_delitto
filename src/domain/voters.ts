import type { Player, Room } from './room'

/** Hanno diritto di voto solo i giocatori con un personaggio. */
export const voters = (room: Room): Player[] => room.players.filter((player) => player.characterId !== null)

export function canAccuse(room: Room, player: Player, characterId: string): boolean {
  if (player.characterId === characterId) return false
  return room.story.characters.some((character) => character.id === characterId && character.accusable)
}
