import { z } from 'zod'
import { organizerChangeSchema } from '../shared/organizers'
import type { ErrorCode } from '../shared/protocol'
import { networkOf } from './attempts'
import { newRoomCode, ROOM_CODE } from './credentials'

export { GateObject } from './gate-object'
export { RoomObject } from './room-object'

const STATUS: Record<ErrorCode, number> = {
  invalid: 400,
  bad_credentials: 401,
  not_allowed: 403,
  not_owner: 403,
  not_found: 404,
  name_taken: 409,
  password_taken: 409,
  room_full: 409,
  wrong_phase: 409,
  busy: 409,
  no_character: 409,
  request_pending: 409,
  cooldown: 409,
  closed: 409,
  too_large: 413,
  too_many_attempts: 429,
  not_configured: 503,
}

const passwordBody = z.object({ password: z.string().max(200) })
const organizersBody = passwordBody.extend({ change: organizerChangeSchema.optional() })
const nameBody = z.object({ name: z.string().max(200) })
const rejoinBody = z.object({ rejoinCode: z.string().max(20) })

export default {
  async fetch(request, env): Promise<Response> {
    const [, api, resource, code, action, ...rest] = new URL(request.url).pathname.split('/')
    if (api !== 'api' || rest.length > 0) return failure('not_found')
    if (resource === 'health' && !code) return Response.json({ ok: true })
    if (resource === 'organizers' && !code && request.method === 'POST') return manageOrganizers(request, env)
    if (resource !== 'rooms') return failure('not_found')
    if (!code) return request.method === 'POST' ? createRoom(request, env) : failure('not_found')
    return visitRoom(request, env, code.toUpperCase(), action)
  },
} satisfies ExportedHandler<Env>

async function createRoom(request: Request, env: Env): Promise<Response> {
  const body = await read(request, passwordBody)
  if (!body) return failure('invalid')
  const check = await gate(env).checkOrganizer(addressOf(request), body.password)
  if (!check.ok) return failure(check.error)
  for (;;) {
    const code = newRoomCode()
    const token = await roomOf(env, code).create(code, check.organizerId)
    if (token) return Response.json({ code, token }, { status: 201 })
  }
}

async function manageOrganizers(request: Request, env: Env): Promise<Response> {
  const body = await read(request, organizersBody)
  if (!body) return failure('invalid')
  const result = await gate(env).manageOrganizers(addressOf(request), body.password, body.change)
  return result.ok ? Response.json({ organizers: result.organizers }) : failure(result.error)
}

async function visitRoom(request: Request, env: Env, code: string, action: string | undefined): Promise<Response> {
  if (!ROOM_CODE.test(code)) return failure('not_found')
  const room = roomOf(env, code)

  switch (`${request.method} ${action ?? ''}`) {
    case 'GET ws':
      return room.fetch(request)

    case 'GET ': {
      const info = await room.info()
      return info ? Response.json(info) : failure('not_found')
    }

    case 'POST players': {
      const body = await read(request, nameBody)
      if (!body) return failure('invalid')
      const entry = await room.enter(body.name)
      if (!entry.ok) return failure(entry.error)
      return Response.json({ token: entry.token, rejoinCode: entry.rejoinCode }, { status: 201 })
    }

    case 'POST rejoin': {
      const body = await read(request, rejoinBody)
      if (!body) return failure('invalid')
      const address = addressOf(request)
      if (!(await gate(env).beginRejoin(address, code))) return failure('too_many_attempts')
      const token = await room.rejoin(body.rejoinCode)
      if (!token) return failure('bad_credentials')
      await gate(env).rejoined(address, code)
      return Response.json({ token })
    }

    case 'POST admin': {
      const body = await read(request, passwordBody)
      if (!body) return failure('invalid')
      const check = await gate(env).checkOrganizer(addressOf(request), body.password)
      if (!check.ok) return failure(check.error)
      const device = await room.addAdminDevice(check.organizerId)
      return device.ok ? Response.json({ token: device.token }) : failure(device.error)
    }

    default:
      return failure('not_found')
  }
}

const gate = (env: Env) => env.GATE.get(env.GATE.idFromName('gate'))
const roomOf = (env: Env, code: string) => env.ROOM.get(env.ROOM.idFromName(code))
const addressOf = (request: Request) => networkOf(request.headers.get('cf-connecting-ip') ?? 'sconosciuto')
const failure = (error: ErrorCode) => Response.json({ error }, { status: STATUS[error] })

async function read<T>(request: Request, schema: z.ZodType<T>): Promise<T | null> {
  const body: unknown = await request.json().catch(() => null)
  return schema.safeParse(body).data ?? null
}
