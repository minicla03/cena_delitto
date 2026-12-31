import { PLAYER_COMMANDS, type Command } from '../shared/protocol'
import { accuse, expireAccusation, settleAccusation } from './accusation'
import { expireBlackout, settleBlackout } from './blackout'
import { direct } from './direction'
import { fail, ok, type Result } from './result'
import type { Actor, Ctx, Room } from './room'
import { assignCharacter, removePlayer } from './roster'
import { editStory } from './story'
import { expireVote, settleVote, vote } from './vote'

/** Unico ingresso delle regole: controlla chi può fare cosa, applica e chiude ciò che è completo. */
export function applyCommand(room: Room, actor: Actor, command: Command, ctx: Ctx): Result {
  if (!isAllowed(room, actor, command)) return fail('not_allowed')
  const result = dispatch(room, actor, command, ctx)
  if (!result.ok) return result
  return ok({ ...settleBlackout(settleAccusation(settleVote(result.room, ctx))), updatedAt: ctx.now })
}

/** Applica lo scadere del tempo. Se non cambia nulla restituisce la stessa stanza. */
export function expire(room: Room, ctx: Ctx): Room {
  return expireBlackout(expireAccusation(expireVote(room, ctx), ctx.now), ctx.now)
}

/** Una stanza dimenticata non resta sul server per sempre. */
const ROOM_LIFETIME_MS = 90 * 24 * 60 * 60 * 1000

export function abandonedAt(room: Room): number {
  return room.updatedAt + ROOM_LIFETIME_MS
}

export function nextDeadline(room: Room): number | null {
  // Buio e attività a tempo non convivono: vedi `settleBlackout`.
  if (room.blackout) return room.blackout.endsAt
  return room.activity && 'endsAt' in room.activity ? room.activity.endsAt : null
}

function isAllowed(room: Room, actor: Actor, command: Command): boolean {
  const forPlayers = PLAYER_COMMANDS.some((type) => type === command.type)
  if (actor.role === 'admin') return !forPlayers
  return forPlayers && room.players.some((player) => player.id === actor.playerId)
}

function dispatch(room: Room, actor: Actor, command: Command, ctx: Ctx): Result {
  switch (command.type) {
    case 'story.basics':
    case 'character.save':
    case 'character.remove':
    case 'act.save':
    case 'act.remove':
    case 'act.move':
    case 'clue.save':
    case 'clue.remove':
    case 'story.import':
      return editStory(room, command)

    case 'player.assign':
      return assignCharacter(room, command.playerId, command.characterId)
    case 'player.remove':
      return removePlayer(room, command.playerId)

    case 'cast.distribute':
    case 'game.start':
    case 'act.goto':
    case 'clue.unlock':
    case 'clue.withdraw':
    case 'settings.save':
    case 'blackout.start':
    case 'blackout.end':
      return direct(room, command, ctx)

    case 'vote.request':
    case 'vote.ignore':
    case 'vote.start':
    case 'vote.cast':
    case 'defense.start':
    case 'defense.end':
    case 'defense.skip':
    case 'activity.cancel':
      return vote(room, actor, command, ctx)

    case 'accusation.start':
    case 'accusation.submit':
    case 'accusation.reveal':
      return accuse(room, actor, command, ctx)
  }
}
