import type { Notebook } from '../../../shared/notebook'
import type { PublicCharacter } from '../../../shared/views'
import { MARK_LABELS } from './mark-labels'

/** Le scelte possibili in un voto o in un'accusa: tutti gli accusabili tranne sé, coi sospetti del taccuino. */
export function suspectOptions(characters: PublicCharacter[], myCharacterId: string, notes: Notebook) {
  return characters
    .filter((character) => character.accusable && character.id !== myCharacterId)
    .map(({ id, name, playerName }) => {
      const mark = notes[id]?.mark
      const hint = [playerName, mark && `per te: ${MARK_LABELS[mark].toLowerCase()}`].filter(Boolean).join(' · ')
      return { value: id, label: name || 'Senza nome', ...(hint && { hint }) }
    })
}
