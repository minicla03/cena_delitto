import { z } from 'zod'
import { storySchema, type Story } from './story'

const FORMAT = 'cena-delitto'
const VERSION = 1

const fileSchema = z.object({ format: z.literal(FORMAT), version: z.literal(VERSION), story: storySchema })

/** Il contenuto di una copia della storia. Non comprende mai i giocatori. */
export function storyFile(story: Story): string {
  return JSON.stringify({ format: FORMAT, version: VERSION, story }, null, 2)
}

/** Legge una copia della storia, o restituisce null se il testo non ne contiene una valida. */
export function parseStoryFile(text: string): Story | null {
  const story = fileSchema.safeParse(parseJson(text.replace(/^\uFEFF/, ''))).data?.story
  if (!story || ![story.characters, story.acts, story.clues].every(hasUniqueIds)) return null
  return withoutBrokenReferences(story)
}

const hasUniqueIds = (items: { id: string }[]) => new Set(items.map((item) => item.id)).size === items.length

function withoutBrokenReferences(story: Story): Story {
  const characterIds = new Set(story.characters.map((character) => character.id))
  const actIds = new Set(story.acts.map((act) => act.id))
  const clues = story.clues.map((clue) => ({
    ...clue,
    actId: clue.actId !== null && actIds.has(clue.actId) ? clue.actId : null,
    recipients: clue.recipients === 'all' ? clue.recipients : clue.recipients.filter((id) => characterIds.has(id)),
  }))
  return { ...story, clues }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}
