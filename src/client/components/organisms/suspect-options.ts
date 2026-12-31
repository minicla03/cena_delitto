import type { PublicCharacter } from '../../../shared/views'

/** Le scelte possibili in un voto o in un'accusa: tutti gli accusabili tranne sé. */
export function suspectOptions(characters: PublicCharacter[], myCharacterId: string) {
  return characters
    .filter((character) => character.accusable && character.id !== myCharacterId)
    .map(({ id, name, playerName }) => ({
      value: id,
      label: name || 'Senza nome',
      ...(playerName && { hint: playerName }),
    }))
}
