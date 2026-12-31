import type { ServerMessage } from '../../shared/protocol'
import { AppError } from '../errors'
import { RoomConnection } from './room-connection'

class FakeSocket extends EventTarget {
  static all: FakeSocket[] = []
  sent: string[] = []
  readyState = 0
  constructor(readonly url: string) {
    super()
    FakeSocket.all.push(this)
  }
  send(data: string) {
    this.sent.push(data)
  }
  close(code = 1000) {
    if (this.readyState === 3) return
    this.readyState = 3
    this.dispatchEvent(Object.assign(new Event('close'), { code }))
  }
  open() {
    this.readyState = 1
    this.dispatchEvent(new Event('open'))
  }
  receive(message: ServerMessage | 'pong') {
    const data = message === 'pong' ? message : JSON.stringify(message)
    this.dispatchEvent(new MessageEvent('message', { data }))
  }
}

const last = () => FakeSocket.all.at(-1)!
const VIEW = { type: 'view', view: { role: 'player' } } as unknown as ServerMessage

const opened: RoomConnection[] = []

function connect() {
  const events = { onView: vi.fn(), onNotes: vi.fn(), onStatus: vi.fn() }
  const connection = new RoomConnection('ws://x/ws', 'token', events, (url) => new FakeSocket(url) as unknown as WebSocket)
  opened.push(connection)
  connection.start()
  return { connection, events }
}

beforeEach(() => {
  vi.useFakeTimers()
  FakeSocket.all = []
})
afterEach(() => {
  opened.splice(0).forEach((connection) => connection.stop())
  vi.useRealTimers()
})

describe('RoomConnection', () => {
  it('si presenta col token e diventa online alla prima vista', () => {
    const { events } = connect()
    last().open()
    expect(JSON.parse(last().sent[0]!)).toEqual({ type: 'hello', token: 'token' })
    expect(events.onStatus).not.toHaveBeenCalledWith('online')
    last().receive(VIEW)
    expect(events.onStatus).toHaveBeenLastCalledWith('online')
    expect(events.onView).toHaveBeenCalledOnce()
  })

  it('si ricollega dopo 1, 2, 4, 8 e al massimo 10 secondi', () => {
    connect()
    for (const seconds of [1, 2, 4, 8, 10, 10]) {
      const count = FakeSocket.all.length
      last().close(1006)
      vi.advanceTimersByTime(seconds * 1000 - 1)
      expect(FakeSocket.all).toHaveLength(count)
      vi.advanceTimersByTime(1)
      expect(FakeSocket.all).toHaveLength(count + 1)
    }
  })

  it('si ricollega subito quando la pagina torna visibile', () => {
    connect()
    last().close(1006)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(FakeSocket.all).toHaveLength(2)
  })

  it('al ritorno in primo piano scopre una connessione morta entro 3 secondi', () => {
    const { events } = connect()
    last().open()
    last().receive(VIEW)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(last().sent.at(-1)).toBe('ping')
    vi.advanceTimersByTime(3000)
    expect(events.onStatus).toHaveBeenLastCalledWith('offline')
  })

  it('considera persa la connessione se pong non arriva in 10 secondi', () => {
    const { events } = connect()
    last().open()
    last().receive(VIEW)
    vi.advanceTimersByTime(25_000)
    expect(last().sent.at(-1)).toBe('ping')
    last().receive('pong')
    vi.advanceTimersByTime(20_000)
    expect(events.onStatus).toHaveBeenLastCalledWith('online')
    vi.advanceTimersByTime(15_000)
    expect(events.onStatus).toHaveBeenLastCalledWith('offline')
  })

  it('un comando si risolve con ack e fallisce con reject', async () => {
    const { connection } = connect()
    last().open()
    last().receive(VIEW)
    const good = connection.send({ type: 'vote.request' })
    const bad = connection.send({ type: 'vote.request' })
    const ids = last().sent.slice(1).map((s) => (JSON.parse(s) as { id: string }).id)
    last().receive({ type: 'ack', id: ids[0]! })
    last().receive({ type: 'reject', id: ids[1]!, error: 'cooldown' })
    await expect(good).resolves.toBeUndefined()
    await expect(bad).rejects.toEqual(new AppError('cooldown'))
  })

  it('alla caduta i comandi in attesa falliscono e non vengono rinviati', async () => {
    const { connection } = connect()
    last().open()
    last().receive(VIEW)
    const pending = connection.send({ type: 'vote.request' })
    last().close(1006)
    await expect(pending).rejects.toMatchObject({ code: 'offline' })
    vi.advanceTimersByTime(1000)
    last().open()
    expect(last().sent).toHaveLength(1)
    await expect(connection.send({ type: 'vote.request' })).rejects.toMatchObject({ code: 'offline' })
  })

  it.each([
    [4401, 'denied'],
    [4403, 'removed'],
    [4410, 'deleted'],
  ])('dopo la chiusura %i non si ricollega', (code, status) => {
    const { events } = connect()
    last().open()
    last().close(code)
    vi.advanceTimersByTime(60_000)
    document.dispatchEvent(new Event('visibilitychange'))
    expect(FakeSocket.all).toHaveLength(1)
    expect(events.onStatus).toHaveBeenLastCalledWith(status)
  })

  it('gli appunti scritti senza rete partono al ritorno, solo l’ultima versione', () => {
    const { connection } = connect()
    connection.sendNote('cuoca', { text: 'uno' })
    connection.sendNote('cuoca', { text: 'due' })
    last().open()
    expect(last().sent).toHaveLength(1)
    last().receive(VIEW)
    expect(last().sent.slice(1).map((s) => JSON.parse(s) as unknown)).toEqual([
      { type: 'note', id: expect.any(String), characterId: 'cuoca', text: 'due' },
    ])
  })

  it('un sospetto segnato senza rete non cancella il testo in attesa', () => {
    const { connection } = connect()
    connection.sendNote('cuoca', { text: 'mente' })
    connection.sendNote('cuoca', { mark: 'suspect' })
    last().open()
    last().receive(VIEW)
    expect(last().sent.slice(1).map((s) => JSON.parse(s) as unknown)).toEqual([
      { type: 'note', id: expect.any(String), characterId: 'cuoca', text: 'mente', mark: 'suspect' },
    ])
  })

  it('un appunto non confermato riparte al ritorno, uno confermato no', () => {
    const { connection } = connect()
    last().open()
    last().receive(VIEW)
    connection.sendNote('conte', { text: 'arrivato' })
    last().receive({ type: 'ack', id: (JSON.parse(last().sent.at(-1)!) as { id: string }).id })
    connection.sendNote('cuoca', { text: 'perso' })
    last().close(1006)
    vi.advanceTimersByTime(1000)
    last().open()
    last().receive(VIEW)
    expect(last().sent.slice(1).map((s) => (JSON.parse(s) as { text: string }).text)).toEqual(['perso'])
  })

  it('un comando senza risposta entro 5 secondi fallisce, anche se se ne inviano altri', async () => {
    const { connection } = connect()
    last().open()
    last().receive(VIEW)
    const vote = expect(connection.send({ type: 'vote.cast', characterId: 'cuoca' })).rejects.toMatchObject({ code: 'offline' })
    vi.advanceTimersByTime(4000)
    connection.sendNote('cuoca', { text: 'testo' })
    vi.advanceTimersByTime(1000)
    await vote
  })

  it('riprova se il collegamento non risponde entro 10 secondi', () => {
    connect()
    vi.advanceTimersByTime(10_000 + 1000)
    expect(FakeSocket.all).toHaveLength(2)
  })

  it('stop chiude senza ricollegarsi', () => {
    const { connection } = connect()
    connection.stop()
    vi.advanceTimersByTime(60_000)
    expect(FakeSocket.all).toHaveLength(1)
  })
})
