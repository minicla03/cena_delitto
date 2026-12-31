import { CLOSE, type ClientMessage, type RoomCommand, type ServerMessage } from '../../shared/protocol'
import type { AdminView, PlayerView } from '../../shared/views'
import { AppError } from '../errors'

export type ConnectionStatus = 'connecting' | 'online' | 'offline' | 'denied' | 'removed' | 'deleted'

export interface ConnectionEvents {
  onView(view: PlayerView | AdminView): void
  onNotes(notes: Record<string, string>): void
  onStatus(status: ConnectionStatus): void
}

const FINAL: Record<number, ConnectionStatus> = {
  [CLOSE.denied]: 'denied',
  [CLOSE.removed]: 'removed',
  [CLOSE.deleted]: 'deleted',
}

const PING_EVERY_MS = 25_000
const ANSWER_WITHIN_MS = 10_000
/** Al risveglio del telefono la connessione è spesso morta senza che il browser lo sappia. */
const ANSWER_ON_WAKE_MS = 3_000
const RETRY_SECONDS = [1, 2, 4, 8, 10]

interface Pending {
  resolve(): void
  reject(error: AppError): void
}

/** Tiene viva la connessione alla stanza e la ristabilisce da sola. */
export class RoomConnection {
  private socket: WebSocket | null = null
  private online = false
  private stopped = false
  private retries = 0
  private lastId = 0
  private readonly pending = new Map<string, Pending>()
  private readonly unsentNotes = new Map<string, string>()
  private retryTimer?: ReturnType<typeof setTimeout>
  private pingTimer?: ReturnType<typeof setTimeout>
  private answerTimer?: ReturnType<typeof setTimeout>

  constructor(
    private readonly url: string,
    private readonly token: string,
    private readonly events: ConnectionEvents,
    private readonly createSocket: (url: string) => WebSocket = (address) => new WebSocket(address),
  ) {}

  start(): void {
    document.addEventListener('visibilitychange', this.wake)
    window.addEventListener('online', this.wake)
    this.events.onStatus('connecting')
    this.open()
  }

  stop(): void {
    this.stopped = true
    document.removeEventListener('visibilitychange', this.wake)
    window.removeEventListener('online', this.wake)
    this.release()
  }

  /** Fallisce subito senza rete: un comando non parte mai in ritardo, a gioco cambiato. */
  send(command: RoomCommand): Promise<void> {
    if (!this.online) return Promise.reject(new AppError('offline'))
    const id = String(++this.lastId)
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject })
      this.transmit({ type: 'command', id, command })
    })
  }

  /** Gli appunti sono personali: se manca la rete partono appena torna. */
  sendNote(characterId: string, text: string): void {
    if (this.online) this.transmit({ type: 'note', characterId, text })
    else this.unsentNotes.set(characterId, text)
  }

  private open(): void {
    clearTimeout(this.retryTimer)
    const socket = this.createSocket(this.url)
    this.socket = socket
    socket.addEventListener('open', () => {
      if (socket === this.socket) this.transmit({ type: 'hello', token: this.token })
    })
    socket.addEventListener('message', (event: MessageEvent<string>) => {
      if (socket === this.socket) this.receive(event.data)
    })
    socket.addEventListener('close', (event) => {
      if (socket === this.socket) this.lost(event.code)
    })
    this.expectAnswer(ANSWER_WITHIN_MS)
  }

  private receive(data: string): void {
    clearTimeout(this.answerTimer)
    this.schedulePing()
    if (data === 'pong') return
    const message = JSON.parse(data) as ServerMessage
    switch (message.type) {
      case 'view':
        this.events.onView(message.view)
        this.becomeOnline()
        break
      case 'notes':
        this.events.onNotes(message.notes)
        break
      case 'ack':
        this.settle(message.id)?.resolve()
        break
      case 'reject':
        this.settle(message.id)?.reject(new AppError(message.error))
    }
  }

  private becomeOnline(): void {
    if (this.online) return
    this.online = true
    this.retries = 0
    this.events.onStatus('online')
    for (const [characterId, text] of this.unsentNotes) this.sendNote(characterId, text)
    this.unsentNotes.clear()
  }

  private lost(code: number): void {
    this.release()
    if (this.stopped) return
    const final = FINAL[code]
    if (final) {
      this.stop()
      this.events.onStatus(final)
      return
    }
    this.events.onStatus('offline')
    const seconds = RETRY_SECONDS[Math.min(this.retries++, RETRY_SECONDS.length - 1)] ?? 10
    this.retryTimer = setTimeout(() => this.open(), seconds * 1000)
  }

  private release(): void {
    for (const timer of [this.retryTimer, this.pingTimer, this.answerTimer]) clearTimeout(timer)
    const { socket } = this
    this.socket = null
    this.online = false
    socket?.close()
    for (const { reject } of this.pending.values()) reject(new AppError('offline'))
    this.pending.clear()
  }

  private readonly wake = (): void => {
    if (document.visibilityState === 'hidden') return
    if (!this.socket) this.open()
    else if (this.online) this.ping(ANSWER_ON_WAKE_MS)
  }

  private schedulePing(): void {
    clearTimeout(this.pingTimer)
    this.pingTimer = setTimeout(() => this.ping(ANSWER_WITHIN_MS), PING_EVERY_MS)
  }

  private ping(within: number): void {
    this.socket?.send('ping')
    this.expectAnswer(within)
  }

  private expectAnswer(within: number): void {
    clearTimeout(this.answerTimer)
    this.answerTimer = setTimeout(() => this.lost(1006), within)
  }

  private settle(id: string): Pending | undefined {
    const pending = this.pending.get(id)
    this.pending.delete(id)
    return pending
  }

  private transmit(message: ClientMessage): void {
    this.socket?.send(JSON.stringify(message))
  }
}
