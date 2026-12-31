import { exports } from 'cloudflare:workers'
import type { ClientMessage, Command, ServerMessage } from '../shared/protocol'
import type { Notebook } from '../shared/notebook'
import type { AdminView, PlayerView } from '../shared/views'

/** Un telefono collegato alla stanza, per i test. */
export class Phone {
  readonly received: ServerMessage[] = []
  closed: number | null = null
  private nextId = 0

  private constructor(private readonly socket: WebSocket) {
    socket.addEventListener('message', (event) => {
      this.received.push(JSON.parse(String(event.data)) as ServerMessage)
    })
    socket.addEventListener('close', (event) => {
      this.closed = event.code
    })
  }

  static async open(code: string): Promise<Phone> {
    const res = await exports.default.fetch(`https://x/api/rooms/${code}/ws`, { headers: { upgrade: 'websocket' } })
    if (!res.webSocket) throw new Error(`connessione rifiutata: ${res.status}`)
    res.webSocket.accept()
    return new Phone(res.webSocket)
  }

  static async connect(code: string, token: string): Promise<Phone> {
    const phone = await Phone.open(code)
    phone.send({ type: 'hello', token })
    await phone.until(() => phone.views.length > 0)
    return phone
  }

  send(message: ClientMessage | string): void {
    this.socket.send(typeof message === 'string' ? message : JSON.stringify(message))
  }

  /** Invia un comando e restituisce null, oppure l'errore ricevuto. */
  async command(command: Command | { type: 'room.delete' } | { type: string }): Promise<string | null> {
    const id = `m${++this.nextId}`
    this.send(JSON.stringify({ type: 'command', id, command }))
    const answer = await this.until(() => this.received.find((m) => 'id' in m && m.id === id))
    return answer.type === 'reject' ? answer.error : null
  }

  close(): void {
    this.socket.close(1000)
  }

  get views(): (AdminView | PlayerView)[] {
    return this.received.flatMap((m) => (m.type === 'view' ? [m.view] : []))
  }

  get player(): PlayerView {
    const view = this.views.at(-1)
    if (view?.role !== 'player') throw new Error('attesa una vista giocatore')
    return view
  }

  get admin(): AdminView {
    const view = this.views.at(-1)
    if (view?.role !== 'admin') throw new Error('attesa una vista admin')
    return view
  }

  get notes(): Notebook | undefined {
    return this.received.flatMap((m) => (m.type === 'notes' ? [m.notes] : [])).at(-1)
  }

  async until<T>(check: () => T): Promise<NonNullable<T>> {
    for (let i = 0; i < 200; i++) {
      const value = check()
      if (value) return value
      await new Promise((resolve) => setTimeout(resolve, 5))
    }
    throw new Error('attesa scaduta')
  }
}
