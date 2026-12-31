import type { VoteResult } from '../shared/protocol'
import { DEFAULT_SETTINGS, EMPTY_STORY, type Accusation, type Phase, type Settings, type Story } from '../shared/story'

export interface Player {
  id: string
  name: string
  characterId: string | null
  rejoinCode: string
  tokenHashes: string[]
}

/** `endsAt` in millisecondi, `duration` in secondi. */
export type Activity =
  | { kind: 'vote'; endsAt: number; duration: number; ballots: Record<string, string> }
  /** Si difende `queue[0]`. Con `endsAt` null si attende che l'admin dia il via. */
  | { kind: 'defense'; queue: string[]; endsAt: number | null; duration: number }
  | { kind: 'accusation'; endsAt: number; duration: number; entries: Record<string, Accusation> }
  | { kind: 'awaitingReveal'; entries: Record<string, Accusation> }

/** Colpo di scena: tutti i telefoni al buio con una frase, fino a `endsAt` in millisecondi. */
export interface Blackout {
  id: string
  text: string
  endsAt: number
}

/** Chi ha la password principale del sito: apre ogni stanza. */
export const MAIN_ORGANIZER = 'main'

export interface Room {
  code: string
  /** L'organizzatore che l'ha creata. */
  ownerId: string
  phase: Phase
  story: Story
  players: Player[]
  settings: Settings
  distributed: boolean
  currentActId: string | null
  /** Indizio → momento dello sblocco. */
  unlocked: Record<string, number>
  voteRequest: { playerId: string; at: number } | null
  /** Giocatore → momento da cui può richiedere di nuovo. */
  cooldowns: Record<string, number>
  activity: Activity | null
  blackout: Blackout | null
  pastVotes: VoteResult[]
  accusations: Record<string, Accusation>
  adminTokenHashes: string[]
  updatedAt: number
}

export type Actor = { role: 'admin' } | { role: 'player'; playerId: string }

export interface Ctx {
  now: number
  newId(): string
}

export function createRoom(code: string, adminTokenHash: string, now: number, ownerId = MAIN_ORGANIZER): Room {
  return {
    code,
    ownerId,
    phase: 'preparation',
    story: EMPTY_STORY,
    players: [],
    settings: DEFAULT_SETTINGS,
    distributed: false,
    currentActId: null,
    unlocked: {},
    voteRequest: null,
    cooldowns: {},
    activity: null,
    blackout: null,
    pastVotes: [],
    accusations: {},
    adminTokenHashes: [adminTokenHash],
    updatedAt: now,
  }
}
