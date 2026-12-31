import { DurableObject } from 'cloudflare:workers'
import { forgive, isBlocked, MAX_ROOM_FAILURES, recordFailure, type Attempts } from './attempts'
import { verifyOrganizer, type OrganizerCheck } from './credentials'

const KEY = 'attempts'

/**
 * Portineria unica dell'app: verifica la password organizzatore e frena chi tira a indovinare.
 * Ogni tentativo si conta prima della verifica e si perdona se riesce, così le richieste
 * contemporanee non aggirano il limite.
 */
export class GateObject extends DurableObject<Env> {
  async checkOrganizer(address: string, password: string): Promise<OrganizerCheck | 'too_many_attempts'> {
    if (isBlocked(this.attempts, address, Date.now())) return 'too_many_attempts'
    this.record(address)
    const result = await verifyOrganizer(password, this.env.ORGANIZER_PASSWORD)
    if (result !== 'bad_credentials') this.forgive(address)
    return result
  }

  /** Falso se l'indirizzo, o la stanza nel suo insieme, ha esaurito i tentativi di rientro. */
  beginRejoin(address: string, code: string): boolean {
    const now = Date.now()
    if (isBlocked(this.attempts, address, now) || isBlocked(this.attempts, roomKey(code), now, MAX_ROOM_FAILURES)) return false
    this.record(address)
    this.record(roomKey(code))
    return true
  }

  rejoined(address: string, code: string): void {
    this.forgive(address)
    this.forgive(roomKey(code))
  }

  private record(key: string): void {
    this.attempts = recordFailure(this.attempts, key, Date.now())
  }

  private forgive(key: string): void {
    this.attempts = forgive(this.attempts, key)
  }

  private get attempts(): Attempts {
    return this.ctx.storage.kv.get<Attempts>(KEY) ?? {}
  }

  private set attempts(value: Attempts) {
    this.ctx.storage.kv.put(KEY, value)
  }
}

const roomKey = (code: string) => `stanza ${code}`
