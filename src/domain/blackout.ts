import { fail, ok, type Result } from './result'
import type { Ctx, Room } from './room'

/** Se l'admin si dimentica di riaccendere, i telefoni non restano bloccati. */
const MAX_DARK_MS = 3 * 60_000

export function startBlackout(room: Room, text: string, ctx: Ctx): Result {
  if (room.phase !== 'running') return fail('wrong_phase')
  if (room.activity) return fail('busy')
  return ok({ ...room, blackout: { id: ctx.newId(), text: text.trim(), endsAt: ctx.now + MAX_DARK_MS } })
}

export function endBlackout(room: Room): Room {
  return room.blackout ? { ...room, blackout: null } : room
}

export function expireBlackout(room: Room, now: number): Room {
  return room.blackout && now >= room.blackout.endsAt ? endBlackout(room) : room
}

/** Chi deve votare o accusare ha bisogno dello schermo. */
export function settleBlackout(room: Room): Room {
  return room.activity || room.phase !== 'running' ? endBlackout(room) : room
}
