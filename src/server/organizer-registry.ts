import type { ErrorCode } from '../shared/protocol'
import { ORGANIZER_LIMITS, type Organizer, type OrganizerChange } from '../shared/organizers'
import { slowHash } from './credentials'

const KEY = 'organizers'

interface Registry {
  /** Comune a tutti: si entra con la sola password, che va confrontata con ognuna. */
  salt: string
  organizers: (Organizer & { passwordHash: string })[]
}

/** Gli organizzatori aggiunti dal proprietario. Delle password conserva solo un hash lento da indovinare. */
export class OrganizerRegistry {
  constructor(private readonly storage: DurableObjectStorage) {}

  list(): Organizer[] {
    return this.registry.organizers.map(({ id, name }) => ({ id, name }))
  }

  async find(password: string): Promise<string | null> {
    if (this.registry.organizers.length === 0) return null
    const passwordHash = await slowHash(password, this.registry.salt)
    return this.registry.organizers.find((organizer) => organizer.passwordHash === passwordHash)?.id ?? null
  }

  async apply(change: OrganizerChange): Promise<ErrorCode | null> {
    if (change.type === 'remove') {
      this.save(this.registry.organizers.filter((organizer) => organizer.id !== change.id))
      return null
    }
    // L'attesa sta tutta qui: da rilettura a salvataggio nessun'altra richiesta si può intromettere.
    const passwordHash = await slowHash(change.password, this.registry.salt)
    const { organizers } = this.registry
    const same = organizers.find((organizer) => organizer.name.toLowerCase() === change.name.toLowerCase())
    if (organizers.some((organizer) => organizer !== same && organizer.passwordHash === passwordHash)) return 'password_taken'
    if (!same && organizers.length >= ORGANIZER_LIMITS.count) return 'invalid'
    const saved = { id: same?.id ?? crypto.randomUUID(), name: change.name, passwordHash }
    this.save([...organizers.filter((organizer) => organizer !== same), saved])
    return null
  }

  private save(organizers: Registry['organizers']): void {
    this.storage.kv.put<Registry>(KEY, { ...this.registry, organizers })
  }

  private get registry(): Registry {
    const saved = this.storage.kv.get<Registry>(KEY)
    if (saved) return saved
    const created: Registry = { salt: crypto.randomUUID(), organizers: [] }
    this.storage.kv.put(KEY, created)
    return created
  }
}
