import { z } from 'zod'
import { MARKS, type Notebook, type NoteChange } from './notebook'
import { accusationSchema, actSchema, characterSchema, clueSchema, LIMITS, settingsSchema, storySchema } from './story'
import type { AdminView, PlayerView } from './views'

const id = z.string().min(1).max(64)

const storyCommands = [
  z.object({ type: z.literal('story.basics'), ...storySchema.pick({ title: true, intro: true, solution: true }).shape }),
  z.object({ type: z.literal('character.save'), character: characterSchema }),
  z.object({ type: z.literal('character.remove'), id }),
  z.object({ type: z.literal('act.save'), act: actSchema }),
  z.object({ type: z.literal('act.remove'), id }),
  z.object({ type: z.literal('act.move'), id, toIndex: z.int().min(0) }),
  z.object({ type: z.literal('clue.save'), clue: clueSchema }),
  z.object({ type: z.literal('clue.remove'), id }),
  z.object({ type: z.literal('story.import'), story: storySchema }),
] as const

const rosterCommands = [
  z.object({ type: z.literal('player.assign'), playerId: id, characterId: id.nullable() }),
  z.object({ type: z.literal('player.remove'), playerId: id }),
] as const

const directionCommands = [
  z.object({ type: z.literal('cast.distribute') }),
  z.object({ type: z.literal('game.start') }),
  z.object({ type: z.literal('act.goto'), id }),
  z.object({ type: z.literal('clue.unlock'), id }),
  z.object({ type: z.literal('clue.withdraw'), id }),
  z.object({ type: z.literal('settings.save'), settings: settingsSchema }),
  z.object({ type: z.literal('blackout.start'), text: z.string().max(LIMITS.blackoutText) }),
  z.object({ type: z.literal('blackout.end') }),
] as const

const voteCommands = [
  z.object({ type: z.literal('vote.request') }),
  z.object({ type: z.literal('vote.ignore') }),
  z.object({ type: z.literal('vote.start') }),
  z.object({ type: z.literal('vote.cast'), characterId: id }),
  z.object({ type: z.literal('defense.start') }),
  z.object({ type: z.literal('defense.end') }),
  z.object({ type: z.literal('defense.skip') }),
  z.object({ type: z.literal('activity.cancel') }),
] as const

const accusationCommands = [
  z.object({ type: z.literal('accusation.start') }),
  z.object({ type: z.literal('accusation.submit'), ...accusationSchema.shape }),
  z.object({ type: z.literal('accusation.reveal') }),
] as const

export const commandSchema = z.discriminatedUnion('type', [
  ...storyCommands,
  ...rosterCommands,
  ...directionCommands,
  ...voteCommands,
  ...accusationCommands,
])

type OneOf<T extends readonly z.ZodType[]> = z.infer<T[number]>
export type StoryCommand = OneOf<typeof storyCommands>
export type RosterCommand = OneOf<typeof rosterCommands>
export type DirectionCommand = OneOf<typeof directionCommands>
export type VoteCommand = OneOf<typeof voteCommands>
export type AccusationCommand = OneOf<typeof accusationCommands>
export type Command = z.infer<typeof commandSchema>

/** Gli unici comandi che un giocatore può inviare. Ogni altro è riservato all'admin. */
export const PLAYER_COMMANDS = ['vote.request', 'vote.cast', 'accusation.submit'] as const satisfies readonly Command['type'][]

export type ErrorCode =
  | 'not_allowed'
  | 'wrong_phase'
  | 'not_found'
  | 'name_taken'
  | 'room_full'
  | 'invalid'
  | 'too_large'
  | 'busy'
  | 'no_character'
  | 'request_pending'
  | 'cooldown'
  | 'closed'
  | 'bad_credentials'
  | 'too_many_attempts'
  | 'not_configured'
  | 'not_owner'
  | 'password_taken'

export interface VoteResult {
  id: string
  closedAt: number
  tally: { characterId: string; name: string; votes: number }[]
  abstained: number
  topIds: string[]
}

/** Oltre ai comandi di gioco, l'admin può eliminare la stanza: lo gestisce il server. */
export const roomCommandSchema = z.union([z.object({ type: z.literal('room.delete') }), commandSchema])
export type RoomCommand = z.infer<typeof roomCommandSchema>

export const clientMessageSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('hello'), token: z.string().max(200) }),
  z.object({ type: z.literal('command'), id, command: z.unknown() }),
  z.object({
    type: z.literal('note'),
    id,
    /** Vuoto per la pagina libera, vedi `FREE_PAGE`. */
    characterId: z.string().max(64),
    text: z.string().max(LIMITS.note).optional(),
    mark: z.enum(MARKS).nullable().optional(),
  }),
])

export type ClientMessage =
  | { type: 'hello'; token: string }
  | { type: 'command'; id: string; command: RoomCommand }
  | ({ type: 'note'; id: string; characterId: string } & NoteChange)

export type ServerMessage =
  | { type: 'view'; view: PlayerView | AdminView }
  | { type: 'notes'; notes: Notebook }
  | { type: 'ack'; id: string }
  | { type: 'reject'; id: string; error: ErrorCode }

/** Motivi di chiusura dopo i quali non ha senso ricollegarsi. */
export const CLOSE = { denied: 4401, removed: 4403, deleted: 4410 } as const
