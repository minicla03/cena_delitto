import type { ErrorCode } from '../shared/protocol'
import type { Room } from './room'

export type Result = { ok: true; room: Room } | { ok: false; error: ErrorCode }

export const ok = (room: Room): Result => ({ ok: true, room })
export const fail = (error: ErrorCode): Result => ({ ok: false, error })
