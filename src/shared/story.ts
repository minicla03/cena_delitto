import { z } from 'zod'

export const LIMITS = {
  shortText: 120,
  longText: 10_000,
  note: 2_000,
  blackoutText: 200,
  storyBytes: 500 * 1024,
  players: 30,
  playerName: 40,
} as const

const id = z.string().min(1).max(64)
const shortText = z.string().max(LIMITS.shortText)
const longText = z.string().max(LIMITS.longText)

export const characterSchema = z.object({
  id,
  name: shortText,
  publicInfo: longText,
  secrets: longText,
  goal: longText,
  costume: longText,
  accusable: z.boolean(),
  guilty: z.boolean(),
})

export const actSchema = z.object({ id, title: shortText, text: longText })

export const clueSchema = z.object({
  id,
  title: shortText,
  text: longText,
  actId: id.nullable(),
  /** `[]` significa nessuno: un indizio non diventa mai pubblico per sbaglio. */
  recipients: z.union([z.literal('all'), z.array(id).max(200)]),
})

export const storySchema = z.object({
  title: shortText,
  intro: longText,
  characters: z.array(characterSchema),
  acts: z.array(actSchema),
  clues: z.array(clueSchema),
  solution: longText,
})

/** Durate in secondi. */
export const settingsSchema = z.object({
  voteSeconds: z.int().min(30).max(300),
  defenseSeconds: z.int().min(30).max(300),
  accusationSeconds: z.int().min(60).max(600),
})

export const accusationSchema = z.object({
  characterId: id,
  motive: longText,
  weapon: longText,
  confirmed: z.boolean(),
})

export type Character = z.infer<typeof characterSchema>
export type Act = z.infer<typeof actSchema>
export type Clue = z.infer<typeof clueSchema>
export type Story = z.infer<typeof storySchema>
export type Settings = z.infer<typeof settingsSchema>
export type Accusation = z.infer<typeof accusationSchema>
export type Phase = 'preparation' | 'running' | 'concluded'

export const DEFAULT_SETTINGS: Settings = { voteSeconds: 60, defenseSeconds: 60, accusationSeconds: 180 }

export const EMPTY_STORY: Story = { title: '', intro: '', characters: [], acts: [], clues: [], solution: '' }
