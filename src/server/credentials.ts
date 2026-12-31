/** Senza 0/O e 1/I/L, che a voce o su carta si confondono. */
const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6

export const ROOM_CODE = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`)

export function newToken(): string {
  return base64url(crypto.getRandomValues(new Uint8Array(32)))
}

/** Si conservano solo gli hash: chi leggesse l'archivio non potrebbe impersonare nessuno. */
export async function hashToken(token: string): Promise<string> {
  return base64url(await sha256(token))
}

export function newRoomCode(): string {
  return Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomBelow(CODE_ALPHABET.length)]).join('')
}

export function newRejoinCode(taken: ReadonlySet<string>): string {
  for (;;) {
    const code = String(randomBelow(1_000_000)).padStart(6, '0')
    if (!taken.has(code)) return code
  }
}

export type OrganizerCheck = 'ok' | 'bad_credentials' | 'not_configured'

export async function verifyOrganizer(given: string, expected: string | undefined): Promise<OrganizerCheck> {
  if (!expected) return 'not_configured'
  return (await samePassword(given, expected)) ? 'ok' : 'bad_credentials'
}

/** Confronto a tempo costante, sugli hash così che nemmeno la lunghezza trapeli. */
export async function samePassword(a: string, b: string): Promise<boolean> {
  const [x, y] = await Promise.all([sha256(a), sha256(b)])
  return crypto.subtle.timingSafeEqual(x, y)
}

/** Per password scelte da persone: provarne molte su un archivio rubato deve costare caro. */
export async function slowHash(password: string, salt: string): Promise<string> {
  const text = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', text.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: text.encode(salt), iterations: 100_000 },
    key,
    256,
  )
  return base64url(new Uint8Array(bits))
}

const sha256 = async (text: string) =>
  new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))

function base64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '')
}

/** Intero casuale uniforme, scartando i valori che favorirebbero i primi numeri. */
function randomBelow(limit: number): number {
  const ceiling = Math.floor(2 ** 32 / limit) * limit
  for (;;) {
    const [value = ceiling] = crypto.getRandomValues(new Uint32Array(1))
    if (value < ceiling) return value % limit
  }
}
