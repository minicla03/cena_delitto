import { DurableObject } from 'cloudflare:workers'
import { MAIN_ORGANIZER } from '../domain/room'
import type { Organizer, OrganizerChange } from '../shared/organizers'
import type { ErrorCode } from '../shared/protocol'
import { forgive, isBlocked, MAX_ROOM_FAILURES, recordFailure, type Attempts } from './attempts'
import { samePassword, verifyOrganizer } from './credentials'
import { OrganizerRegistry } from './organizer-registry'

const KEY = 'attempts'

type Refusal = { ok: false; error: ErrorCode }

/**
 * Portineria unica dell'app: verifica la password organizzatore e frena chi tira a indovinare.
 * Ogni tentativo si conta prima della verifica e si perdona se riesce, così le richieste
 * contemporanee non aggirano il limite.
 */
export class GateObject extends DurableObject<Env> {
  private readonly organizers = new OrganizerRegistry(this.ctx.storage)

  /** Riconosce di chi è la password: quella principale, o quella di un organizzatore aggiunto. */
  async checkOrganizer(address: string, password: string): Promise<{ ok: true; organizerId: string } | Refusal> {
    if (isBlocked(this.attempts, address, Date.now())) return { ok: false, error: 'too_many_attempts' }
    this.record(address)
    const main = await verifyOrganizer(password, this.env.ORGANIZER_PASSWORD)
    const organizerId = main === 'ok' ? MAIN_ORGANIZER : await this.organizers.find(password)
    if (!organizerId && main === 'bad_credentials') return { ok: false, error: main }
    this.forgive(address)
    return organizerId ? { ok: true, organizerId } : { ok: false, error: 'not_configured' }
  }

  /** Elenca gli organizzatori aggiunti, dopo l'eventuale modifica. Solo con la password principale. */
  async manageOrganizers(
    address: string,
    password: string,
    change?: OrganizerChange,
  ): Promise<{ ok: true; organizers: Organizer[] } | Refusal> {
    const check = await this.checkOrganizer(address, password)
    if (!check.ok) return check
    if (check.organizerId !== MAIN_ORGANIZER) return { ok: false, error: 'not_allowed' }
    if (change?.type === 'save' && (await samePassword(change.password, password))) return { ok: false, error: 'password_taken' }
    const error = change ? await this.organizers.apply(change) : null
    return error ? { ok: false, error } : { ok: true, organizers: this.organizers.list() }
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
