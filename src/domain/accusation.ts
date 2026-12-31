import type { AccusationCommand } from '../shared/protocol'
import { fail, ok, type Result } from './result'
import type { Actor, Ctx, Room } from './room'
import { canAccuse, voters } from './voters'

export function accuse(room: Room, actor: Actor, command: AccusationCommand, ctx: Ctx): Result {
  if (room.phase !== 'running') return fail('wrong_phase')
  const { activity } = room

  switch (command.type) {
    case 'accusation.start': {
      if (activity) return fail('busy')
      if (voters(room).length === 0) return fail('no_character')
      const duration = room.settings.accusationSeconds
      return ok({
        ...room,
        voteRequest: null,
        activity: { kind: 'accusation', endsAt: ctx.now + duration * 1000, duration, entries: {} },
      })
    }

    case 'accusation.submit': {
      if (activity?.kind !== 'accusation' || ctx.now >= activity.endsAt) return fail('closed')
      const player = voters(room).find((voter) => actor.role === 'player' && voter.id === actor.playerId)
      if (!player) return fail('no_character')
      if (!canAccuse(room, player, command.characterId)) return fail('invalid')
      const { type: _type, ...accusation } = command
      return ok({ ...room, activity: { ...activity, entries: { ...activity.entries, [player.id]: accusation } } })
    }

    case 'accusation.reveal':
      if (activity?.kind !== 'awaitingReveal') return fail('wrong_phase')
      return ok({ ...room, phase: 'concluded', activity: null, accusations: activity.entries })
  }
}

/** Raccoglie le accuse se tutti gli aventi diritto hanno confermato. */
export function settleAccusation(room: Room): Room {
  const { activity } = room
  if (activity?.kind !== 'accusation') return room
  return voters(room).every((player) => activity.entries[player.id]?.confirmed) ? collect(room) : room
}

export function expireAccusation(room: Room, now: number): Room {
  return room.activity?.kind === 'accusation' && now >= room.activity.endsAt ? collect(room) : room
}

const collect = (room: Room): Room =>
  room.activity?.kind === 'accusation'
    ? { ...room, activity: { kind: 'awaitingReveal', entries: room.activity.entries } }
    : room
