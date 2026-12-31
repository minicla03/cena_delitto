import type { VoteResult } from './protocol'
import type { Accusation, Act, Character, Phase, Settings, Story } from './story'

export interface PublicCharacter {
  id: string
  name: string
  publicInfo: string
  accusable: boolean
  /** Chi lo interpreta; null finché i personaggi non sono distribuiti. */
  playerName: string | null
}

export type Sheet = Omit<Character, 'guilty' | 'accusable'>

export interface SeenClue {
  id: string
  title: string
  text: string
  private: boolean
  unlockedAt: number
}

/** `endsAt` in millisecondi secondo il server, `duration` in secondi. */
export type PlayerActivity =
  | { kind: 'vote'; endsAt: number; duration: number; myChoice: string | null; votesCast: number; voters: number }
  | { kind: 'defense'; characterId: string; endsAt: number | null; duration: number }
  | { kind: 'accusation'; endsAt: number; duration: number; mine: Accusation | null }
  | { kind: 'awaitingReveal' }

/** Le luci sono spente su tutti i telefoni. */
export interface BlackoutView {
  id: string
  text: string
}

export interface Outcome {
  solution: string
  guiltyIds: string[]
  accusations: { playerName: string; characterId: string; motive: string; weapon: string; correct: boolean }[]
}

export interface PlayerView {
  role: 'player'
  serverNow: number
  code: string
  phase: Phase
  title: string
  intro: string
  me: { id: string; name: string; rejoinCode: string; sheet: Sheet | null }
  characters: PublicCharacter[]
  acts: Act[]
  clues: SeenClue[]
  request: { state: 'available' | 'pending' | 'cooldown' | 'unavailable'; until: number | null }
  activity: PlayerActivity | null
  blackout: BlackoutView | null
  pastVotes: VoteResult[]
  outcome: Outcome | null
}

export interface RosterEntry {
  id: string
  name: string
  characterId: string | null
  rejoinCode: string
  online: boolean
}

export interface AdminActivity {
  kind: 'vote' | 'defense' | 'accusation' | 'awaitingReveal'
  endsAt: number | null
  duration: number
  /** Chi si sta difendendo. */
  characterId: string | null
  done: number
  total: number
}

export interface AdminView {
  role: 'admin'
  serverNow: number
  code: string
  phase: Phase
  story: Story
  settings: Settings
  distributed: boolean
  players: RosterEntry[]
  currentActId: string | null
  unlocked: Record<string, number>
  requestedBy: string | null
  activity: AdminActivity | null
  blackout: BlackoutView | null
  pastVotes: VoteResult[]
  outcome: Outcome | null
}
