import type { VoteCommand, VoteResult } from '../shared/protocol'
import { fail, ok, type Result } from './result'
import type { Activity, Actor, Ctx, Player, Room } from './room'
import { canAccuse, voters } from './voters'

/** Attesa prima di poter richiedere un voto ignorato dall'admin. */
export const REQUEST_COOLDOWN_MS = 120_000

type Vote = Extract<Activity, { kind: 'vote' }>
type Defense = Extract<Activity, { kind: 'defense' }>

export function vote(room: Room, actor: Actor, command: VoteCommand, ctx: Ctx): Result {
  if (room.phase !== 'running') return fail('wrong_phase')
  const { activity } = room

  switch (command.type) {
    case 'vote.request':
      return request(room, playerOf(room, actor), ctx)

    case 'vote.ignore': {
      if (!room.voteRequest) return fail('not_found')
      const cooldowns = { ...room.cooldowns, [room.voteRequest.playerId]: ctx.now + REQUEST_COOLDOWN_MS }
      return ok({ ...room, voteRequest: null, cooldowns })
    }

    case 'vote.start': {
      if (activity) return fail('busy')
      if (voters(room).length === 0) return fail('no_character')
      const duration = room.settings.voteSeconds
      return ok({
        ...room,
        voteRequest: null,
        activity: { kind: 'vote', endsAt: ctx.now + duration * 1000, duration, ballots: {} },
      })
    }

    case 'vote.cast': {
      if (activity?.kind !== 'vote' || ctx.now >= activity.endsAt) return fail('closed')
      const player = playerOf(room, actor)
      if (!player?.characterId) return fail('no_character')
      if (!canAccuse(room, player, command.characterId)) return fail('invalid')
      return ok({
        ...room,
        activity: { ...activity, ballots: { ...activity.ballots, [player.id]: command.characterId } },
      })
    }

    case 'defense.start':
      if (activity?.kind !== 'defense') return fail('wrong_phase')
      if (activity.endsAt !== null) return ok(room)
      return ok({ ...room, activity: { ...activity, endsAt: ctx.now + activity.duration * 1000 } })

    case 'defense.end':
      return activity?.kind === 'defense' ? ok(nextDefense(room, activity)) : fail('wrong_phase')

    case 'defense.skip':
      return activity?.kind === 'defense' ? ok({ ...room, activity: null }) : fail('wrong_phase')

    case 'activity.cancel':
      return activity ? ok({ ...room, activity: null }) : fail('wrong_phase')
  }
}

function request(room: Room, player: Player | undefined, ctx: Ctx): Result {
  if (!player?.characterId) return fail('no_character')
  if (room.activity) return fail('busy')
  if (room.voteRequest) return fail('request_pending')
  if (ctx.now < (room.cooldowns[player.id] ?? 0)) return fail('cooldown')
  return ok({ ...room, voteRequest: { playerId: player.id, at: ctx.now } })
}

/** Chiude il voto se hanno votato tutti gli aventi diritto. */
export function settleVote(room: Room, ctx: Ctx): Room {
  const { activity } = room
  if (activity?.kind !== 'vote') return room
  return voters(room).every((player) => player.id in activity.ballots) ? closeVote(room, activity, ctx) : room
}

/** Applica la fine del tempo a voto e difesa. */
export function expireVote(room: Room, ctx: Ctx): Room {
  const { activity } = room
  if (activity?.kind === 'vote' && ctx.now >= activity.endsAt) return closeVote(room, activity, ctx)
  if (activity?.kind === 'defense' && activity.endsAt !== null && ctx.now >= activity.endsAt)
    return nextDefense(room, activity)
  return room
}

function closeVote(room: Room, activity: Vote, ctx: Ctx): Room {
  const result = count(room, activity, ctx)
  const queue = result.topIds.filter((id) => room.players.some((player) => player.characterId === id))
  const defense: Defense = { kind: 'defense', queue, endsAt: null, duration: room.settings.defenseSeconds }
  return { ...room, pastVotes: [...room.pastVotes, result], activity: queue.length > 0 ? defense : null }
}

function count(room: Room, { ballots }: Vote, ctx: Ctx): VoteResult {
  const choices = Object.values(ballots)
  const tally = room.story.characters
    .map(({ id, name, accusable }) => ({ characterId: id, name, accusable, votes: choices.filter((c) => c === id).length }))
    .filter((entry) => entry.accusable || entry.votes > 0)
    .map(({ characterId, name, votes }) => ({ characterId, name, votes }))
  const most = Math.max(0, ...tally.map((entry) => entry.votes))
  return {
    id: ctx.newId(),
    closedAt: ctx.now,
    tally,
    abstained: voters(room).length - choices.length,
    topIds: most === 0 ? [] : tally.filter((entry) => entry.votes === most).map((entry) => entry.characterId),
  }
}

function nextDefense(room: Room, activity: Defense): Room {
  const queue = activity.queue.slice(1)
  return { ...room, activity: queue.length > 0 ? { ...activity, queue, endsAt: null } : null }
}

const playerOf = (room: Room, actor: Actor): Player | undefined =>
  actor.role === 'player' ? room.players.find((player) => player.id === actor.playerId) : undefined
