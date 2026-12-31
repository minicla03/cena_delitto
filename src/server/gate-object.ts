import { DurableObject } from 'cloudflare:workers'
import { forgive, isBlocked, recordFailure, type Attempts } from './attempts'
import { verifyOrganizer, type OrganizerCheck } from './credentials'

const KEY = 'attempts'

/**
 * Portineria unica dell'app: verifica la password organizzatore e frena chi tira a indovinare.
 * Ogni tentativo si conta prima della verifica e si perdona se riesce, così le richieste
 * contemporanee non aggirano il limite.
 */
export class GateObject extends DurableObject<Env> {
  async checkOrganizer(address: string, password: string): Promise<OrganizerCheck | 'too_many_attempts'> {
    if (!this.begin(address)) return 'too_many_attempts'
    const result = await verifyOrganizer(password, this.env.ORGANIZER_PASSWORD)
    if (result !== 'bad_credentials') this.succeed(address)
    return result
  }

  /** Falso se l'indirizzo ha esaurito i tentativi. */
  begin(address: string): boolean {
    const now = Date.now()
    if (isBlocked(this.attempts, address, now)) return false
    this.attempts = recordFailure(this.attempts, address, now)
    return true
  }

  succeed(address: string): void {
    this.attempts = forgive(this.attempts, address)
  }

  private get attempts(): Attempts {
    return this.ctx.storage.kv.get<Attempts>(KEY) ?? {}
  }

  private set attempts(value: Attempts) {
    this.ctx.storage.kv.put(KEY, value)
  }
}
