import type { Act, Clue } from '../shared/story'
import type { AdminActivity, AdminView, BlackoutView, Outcome, PlayerActivity, PlayerView, PublicCharacter, SeenClue, Sheet } from '../shared/views'
import type { Player, Room } from './room'
import { voters } from './voters'

/*
 * Ogni vista si costruisce campo per campo. Non copiare mai la stanza togliendo chiavi:
 * un campo segreto aggiunto in futuro finirebbe sui telefoni.
 */

export function playerView(room: Room, playerId: string, now: number): PlayerView {
  const me = room.players.find((player) => player.id === playerId)
  if (!me) throw new Error('giocatore inesistente')
  return {
    role: 'player',
    serverNow: now,
    code: room.code,
    phase: room.phase,
    title: room.story.title,
    intro: room.story.intro,
    me: { id: me.id, name: me.name, rejoinCode: me.rejoinCode, sheet: sheetOf(room, me) },
    characters: publicCharacters(room),
    acts: revealedActs(room),
    clues: cluesFor(room, me),
    request: requestState(room, me, now),
    activity: playerActivity(room, me),
    blackout: blackoutOf(room),
    pastVotes: room.pastVotes,
    outcome: outcomeOf(room),
  }
}

export function adminView(room: Room, online: ReadonlySet<string>, now: number): AdminView {
  return {
    role: 'admin',
    serverNow: now,
    code: room.code,
    phase: room.phase,
    story: room.story,
    settings: room.settings,
    distributed: room.distributed,
    players: room.players.map(({ id, name, characterId, rejoinCode }) => ({
      id,
      name,
      characterId,
      rejoinCode,
      online: online.has(id),
    })),
    currentActId: room.currentActId,
    unlocked: room.unlocked,
    requestedBy: room.voteRequest?.playerId ?? null,
    activity: adminActivity(room),
    blackout: blackoutOf(room),
    pastVotes: room.pastVotes,
    outcome: outcomeOf(room),
  }
}

function sheetOf(room: Room, me: Player): Sheet | null {
  const character = room.story.characters.find((other) => other.id === me.characterId)
  if (!room.distributed || !character) return null
  const { id, name, publicInfo, secrets, goal, costume } = character
  return { id, name, publicInfo, secrets, goal, costume }
}

function publicCharacters(room: Room): PublicCharacter[] {
  return room.story.characters.map(({ id, name, publicInfo, accusable }) => ({
    id,
    name,
    publicInfo,
    accusable,
    playerName: room.distributed ? (room.players.find((player) => player.characterId === id)?.name ?? null) : null,
  }))
}

function revealedActs(room: Room): Act[] {
  const current = room.story.acts.findIndex((act) => act.id === room.currentActId)
  return room.story.acts.slice(0, current + 1)
}

function cluesFor(room: Room, me: Player): SeenClue[] {
  const isForMe = ({ recipients }: Clue) =>
    recipients === 'all' || (me.characterId !== null && recipients.includes(me.characterId))
  return room.story.clues
    .flatMap((clue) => {
      const unlockedAt = room.unlocked[clue.id]
      if (unlockedAt === undefined || !isForMe(clue)) return []
      return [{ id: clue.id, title: clue.title, text: clue.text, private: clue.recipients !== 'all', unlockedAt }]
    })
    .sort((a, b) => b.unlockedAt - a.unlockedAt)
}

function requestState(room: Room, me: Player, now: number): PlayerView['request'] {
  if (room.phase !== 'running' || me.characterId === null) return { state: 'unavailable', until: null }
  if (room.voteRequest) return { state: 'pending', until: null }
  const until = room.cooldowns[me.id] ?? 0
  return until > now ? { state: 'cooldown', until } : { state: 'available', until: null }
}

function playerActivity(room: Room, me: Player): PlayerActivity | null {
  const { activity } = room
  switch (activity?.kind) {
    case undefined:
      return null
    case 'vote':
      return {
        kind: 'vote',
        endsAt: activity.endsAt,
        duration: activity.duration,
        myChoice: activity.ballots[me.id] ?? null,
        votesCast: Object.keys(activity.ballots).length,
        voters: voters(room).length,
      }
    case 'defense':
      return {
        kind: 'defense',
        characterId: activity.queue[0] ?? '',
        endsAt: activity.endsAt,
        duration: activity.duration,
      }
    case 'accusation':
      return {
        kind: 'accusation',
        endsAt: activity.endsAt,
        duration: activity.duration,
        mine: activity.entries[me.id] ?? null,
      }
    case 'awaitingReveal':
      return { kind: 'awaitingReveal' }
  }
}

function adminActivity(room: Room): AdminActivity | null {
  const { activity } = room
  const total = voters(room).length
  switch (activity?.kind) {
    case undefined:
      return null
    case 'vote': {
      const { kind, endsAt, duration, ballots } = activity
      return { kind, endsAt, duration, characterId: null, done: Object.keys(ballots).length, total }
    }
    case 'defense': {
      const { kind, endsAt, duration, queue } = activity
      return { kind, endsAt, duration, characterId: queue[0] ?? null, done: 0, total: queue.length }
    }
    case 'accusation': {
      const { kind, endsAt, duration, entries } = activity
      const done = Object.values(entries).filter((entry) => entry.confirmed).length
      return { kind, endsAt, duration, characterId: null, done, total }
    }
    case 'awaitingReveal':
      return {
        kind: 'awaitingReveal',
        endsAt: null,
        duration: 0,
        characterId: null,
        done: Object.keys(activity.entries).length,
        total,
      }
  }
}

function blackoutOf({ blackout }: Room): BlackoutView | null {
  return blackout && { id: blackout.id, text: blackout.text }
}

function outcomeOf(room: Room): Outcome | null {
  if (room.phase !== 'concluded') return null
  const guiltyIds = room.story.characters.filter((character) => character.guilty).map((character) => character.id)
  return {
    solution: room.story.solution,
    guiltyIds,
    accusations: room.players.flatMap((player) => {
      const accusation = room.accusations[player.id]
      if (!accusation) return []
      const { characterId, motive, weapon } = accusation
      return [{ playerName: player.name, characterId, motive, weapon, correct: guiltyIds.includes(characterId) }]
    }),
  }
}
