import type { StoryCommand } from '../shared/protocol'
import { LIMITS, type Act, type Clue, type Story } from '../shared/story'
import { fail, ok, type Result } from './result'
import type { Room } from './room'

/** Applica una modifica dell'admin alla storia. */
export function editStory(room: Room, command: StoryCommand): Result {
  if (room.phase === 'concluded') return fail('wrong_phase')

  switch (command.type) {
    case 'story.basics': {
      const { title, intro, solution } = command
      return withStory(room, { title, intro, solution })
    }
    case 'character.save':
      return withStory(room, { characters: upsert(room.story.characters, command.character) })
    case 'character.remove':
      return removeCharacter(room, command.id)
    case 'act.save':
      return withStory(room, { acts: upsert(room.story.acts, command.act) })
    case 'act.remove':
      return removeAct(room, command.id)
    case 'act.move':
      return moveAct(room, command.id, command.toIndex)
    case 'clue.save':
      return withStory(room, { clues: upsert(room.story.clues, command.clue) })
    case 'clue.remove':
      return removeClue(room, command.id)
    case 'story.import':
      return importStory(room, command.story)
  }
}

function withStory(room: Room, changes: Partial<Story>): Result {
  const story = { ...room.story, ...changes }
  const bytes = new TextEncoder().encode(JSON.stringify(story)).length
  return bytes > LIMITS.storyBytes ? fail('too_large') : ok({ ...room, story })
}

/** I personaggi cambiano: assegnazioni e buste già distribuite non valgono più. */
function importStory(room: Room, story: Story): Result {
  if (room.phase !== 'preparation') return fail('wrong_phase')
  const players = room.players.map((player) => ({ ...player, characterId: null }))
  return withStory({ ...room, players, distributed: false }, story)
}

function upsert<T extends { id: string }>(items: T[], item: T): T[] {
  return has(items, item.id) ? items.map((other) => (other.id === item.id ? item : other)) : [...items, item]
}

const has = (items: { id: string }[], id: string) => items.some((item) => item.id === id)
const without = <T extends { id: string }>(items: T[], id: string) => items.filter((item) => item.id !== id)

function removeCharacter(room: Room, id: string): Result {
  if (!has(room.story.characters, id)) return fail('not_found')
  if (room.activity) return fail('busy')
  const clues: Clue[] = room.story.clues.map((clue) =>
    clue.recipients === 'all' ? clue : { ...clue, recipients: clue.recipients.filter((other) => other !== id) },
  )
  const players = room.players.map((player) => (player.characterId === id ? { ...player, characterId: null } : player))
  return withStory({ ...room, players }, { characters: without(room.story.characters, id), clues })
}

/** A gioco iniziato si toccano solo gli atti che i giocatori non hanno ancora visto. */
function isStillHidden(room: Room, index: number): boolean {
  return room.phase === 'preparation' || index > room.story.acts.findIndex((act) => act.id === room.currentActId)
}

function removeAct(room: Room, id: string): Result {
  const index = room.story.acts.findIndex((act) => act.id === id)
  if (index < 0) return fail('not_found')
  if (!isStillHidden(room, index)) return fail('wrong_phase')
  const clues = room.story.clues.map((clue) => (clue.actId === id ? { ...clue, actId: null } : clue))
  return withStory(room, { acts: without(room.story.acts, id), clues })
}

function moveAct(room: Room, id: string, toIndex: number): Result {
  const { acts } = room.story
  const from = acts.findIndex((act) => act.id === id)
  const act: Act | undefined = acts[from]
  if (!act) return fail('not_found')
  const to = Math.min(toIndex, acts.length - 1)
  if (!isStillHidden(room, from) || !isStillHidden(room, to)) return fail('wrong_phase')
  return withStory(room, { acts: without(acts, id).toSpliced(to, 0, act) })
}

function removeClue(room: Room, id: string): Result {
  if (!has(room.story.clues, id)) return fail('not_found')
  const unlocked = Object.fromEntries(Object.entries(room.unlocked).filter(([clueId]) => clueId !== id))
  return withStory({ ...room, unlocked }, { clues: without(room.story.clues, id) })
}
