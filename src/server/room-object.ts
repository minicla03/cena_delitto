import { DurableObject } from 'cloudflare:workers'
import { abandonedAt, applyCommand, expire, nextDeadline } from '../domain/apply'
import { createRoom, MAIN_ORGANIZER, type Actor, type Ctx, type Room } from '../domain/room'
import { addPlayer } from '../domain/roster'
import { adminView, playerView } from '../domain/views'
import { FREE_PAGE, type NoteChange } from '../shared/notebook'
import { clientMessageSchema, CLOSE, roomCommandSchema, type ErrorCode, type ServerMessage } from '../shared/protocol'
import { hashToken, newRejoinCode, newToken } from './credentials'
import { RoomRepository } from './room-repository'

/** Quanti dispositivi restano riconosciuti per persona. */
const MAX_DEVICES = 20

type Entry = { ok: true; token: string; rejoinCode: string } | { ok: false; error: ErrorCode }

/** Una stanza: applica le regole, conserva lo stato e manda a ognuno la propria vista. */
export class RoomObject extends DurableObject<Env> {
  private readonly rooms: RoomRepository

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.rooms = new RoomRepository(ctx.storage)
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'))
  }

  // Accesso

  /** Restituisce il token dell'admin, o null se il codice è già in uso. */
  async create(code: string, ownerId: string): Promise<string | null> {
    const token = newToken()
    const hash = await hashToken(token)
    if (this.rooms.exists()) return null
    const room = createRoom(code, hash, Date.now(), ownerId)
    this.rooms.create(room)
    this.schedule(room)
    return token
  }

  info(): { code: string; title: string } | null {
    const room = this.rooms.load()
    return room && { code: room.code, title: room.story.title }
  }

  async enter(name: string): Promise<Entry> {
    const token = newToken()
    const tokenHash = await hashToken(token)
    const room = this.advance()
    if (!room) return { ok: false, error: 'not_found' }
    const rejoinCode = newRejoinCode(new Set(room.players.map((player) => player.rejoinCode)))
    const result = addPlayer(room, { id: crypto.randomUUID(), name, rejoinCode, tokenHash })
    if (!result.ok) return result
    this.commit({ ...result.room, updatedAt: Date.now() })
    return { ok: true, token, rejoinCode }
  }

  /** Restituisce un nuovo token, o null se il codice di rientro è sbagliato. */
  async rejoin(rejoinCode: string): Promise<string | null> {
    const token = newToken()
    const hash = await hashToken(token)
    const room = this.rooms.load()
    if (!room?.players.some((player) => player.rejoinCode === rejoinCode)) return null
    const players = room.players.map((player) =>
      player.rejoinCode === rejoinCode ? { ...player, tokenHashes: withDevice(player.tokenHashes, hash) } : player,
    )
    this.rooms.save({ ...room, players })
    return token
  }

  /** La regia si apre a chi ha creato la stanza e al proprietario del sito. */
  async addAdminDevice(organizerId: string): Promise<{ ok: true; token: string } | { ok: false; error: ErrorCode }> {
    const token = newToken()
    const hash = await hashToken(token)
    const room = this.rooms.load()
    if (!room) return { ok: false, error: 'not_found' }
    if (organizerId !== MAIN_ORGANIZER && organizerId !== room.ownerId) return { ok: false, error: 'not_owner' }
    this.rooms.save({ ...room, adminTokenHashes: withDevice(room.adminTokenHashes, hash) })
    return { ok: true, token }
  }

  // Collegamento in diretta

  override async fetch(request: Request): Promise<Response> {
    if (request.headers.get('upgrade') !== 'websocket') return new Response(null, { status: 426 })
    const { 0: client, 1: server } = new WebSocketPair()
    if (this.rooms.exists()) this.ctx.acceptWebSocket(server)
    else {
      // Il browser non mostra all'app un rifiuto 404: solo il motivo di chiusura le dice di non riprovare.
      server.accept()
      server.close(CLOSE.deleted)
    }
    return new Response(null, { status: 101, webSocket: client })
  }

  override async webSocketMessage(socket: WebSocket, raw: string | ArrayBuffer): Promise<void> {
    const actor = actorOf(socket)
    const message = clientMessageSchema.safeParse(parseJson(raw)).data
    if (!actor) {
      if (message?.type === 'hello') await this.welcome(socket, message.token)
      else socket.close(CLOSE.denied)
      return
    }
    if (message?.type === 'command') await this.execute(socket, actor, message.id, message.command)
    if (message?.type === 'note' && actor.role === 'player') {
      this.note(actor.playerId, message.characterId, message)
      send(socket, { type: 'ack', id: message.id })
    }
  }

  override webSocketClose(socket: WebSocket): void {
    if (actorOf(socket)?.role === 'player') this.announcePresence(socket)
  }

  override webSocketError(socket: WebSocket): void {
    this.webSocketClose(socket)
  }

  override async alarm(): Promise<void> {
    const room = this.advance()
    if (room && Date.now() >= abandonedAt(room)) return this.delete()
    if (room) this.schedule(room)
  }

  private async welcome(socket: WebSocket, token: string): Promise<void> {
    const hash = await hashToken(token)
    const room = this.advance()
    const actor = room && identify(room, hash)
    if (!actor) return socket.close(CLOSE.denied)
    socket.serializeAttachment(actor)
    this.sendView(socket, room, actor)
    if (actor.role === 'player') {
      send(socket, { type: 'notes', notes: this.rooms.notesOf(actor.playerId) })
      this.announcePresence()
    }
  }

  private async execute(socket: WebSocket, actor: Actor, id: string, raw: unknown): Promise<void> {
    const command = roomCommandSchema.safeParse(raw).data
    if (!command) return send(socket, { type: 'reject', id, error: 'invalid' })
    const room = this.advance()
    if (!room) return socket.close(CLOSE.deleted)

    if (command.type === 'room.delete') {
      if (actor.role !== 'admin') return send(socket, { type: 'reject', id, error: 'not_allowed' })
      return this.delete()
    }

    const result = applyCommand(room, actor, command, clock())
    if (!result.ok) return send(socket, { type: 'reject', id, error: result.error })
    if (command.type === 'player.remove') this.disconnect(command.playerId)
    this.commit(result.room)
    // Prima la vista e poi la conferma: chi salva ritrova subito il valore nuovo.
    send(socket, { type: 'ack', id })
  }

  private note(playerId: string, characterId: string, change: NoteChange): void {
    const characters = this.rooms.load()?.story.characters
    if (characters && (characterId === FREE_PAGE || characters.some((character) => character.id === characterId)))
      this.rooms.saveNote(playerId, characterId, change)
  }

  // Stato

  /** Carica la stanza applicando ciò che è scaduto nel frattempo. */
  private advance(): Room | null {
    const room = this.rooms.load()
    if (!room) return null
    const current = expire(room, clock())
    if (current !== room) this.commit(current)
    return current
  }

  private commit(room: Room): void {
    this.rooms.save(room)
    this.schedule(room)
    const online = this.online()
    for (const socket of this.ctx.getWebSockets()) {
      const actor = actorOf(socket)
      if (actor) this.sendView(socket, room, actor, online)
    }
  }

  private schedule(room: Room): void {
    const next = Math.min(nextDeadline(room) ?? Infinity, abandonedAt(room))
    this.ctx.waitUntil(this.ctx.storage.setAlarm(next))
  }

  private async delete(): Promise<void> {
    await this.rooms.clear()
    for (const socket of this.ctx.getWebSockets()) socket.close(CLOSE.deleted)
  }

  private sendView(socket: WebSocket, room: Room, actor: Actor, online = this.online()): void {
    const now = Date.now()
    if (actor.role === 'admin') send(socket, { type: 'view', view: adminView(room, online, now) })
    else if (room.players.some((player) => player.id === actor.playerId))
      send(socket, { type: 'view', view: playerView(room, actor.playerId, now) })
  }

  private announcePresence(leaving?: WebSocket): void {
    const room = this.rooms.load()
    if (!room) return
    const online = this.online(leaving)
    for (const socket of this.ctx.getWebSockets()) {
      const actor = actorOf(socket)
      if (actor?.role === 'admin') this.sendView(socket, room, actor, online)
    }
  }

  private online(leaving?: WebSocket): Set<string> {
    const actors = this.ctx.getWebSockets().filter((socket) => socket !== leaving).map(actorOf)
    return new Set(actors.flatMap((actor) => (actor?.role === 'player' ? [actor.playerId] : [])))
  }

  private disconnect(playerId: string): void {
    for (const socket of this.ctx.getWebSockets()) {
      const actor = actorOf(socket)
      if (actor?.role === 'player' && actor.playerId === playerId) socket.close(CLOSE.removed)
    }
  }
}

const clock = (): Ctx => ({ now: Date.now(), newId: () => crypto.randomUUID() })

const actorOf = (socket: WebSocket) => socket.deserializeAttachment() as Actor | null

const withDevice = (hashes: string[], hash: string) => [...hashes, hash].slice(-MAX_DEVICES)

function identify(room: Room, hash: string): Actor | null {
  if (room.adminTokenHashes.includes(hash)) return { role: 'admin' }
  const player = room.players.find((other) => other.tokenHashes.includes(hash))
  return player ? { role: 'player', playerId: player.id } : null
}

function send(socket: WebSocket, message: ServerMessage): void {
  if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message))
}

function parseJson(raw: string | ArrayBuffer): unknown {
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
