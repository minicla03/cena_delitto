import type { ErrorCode } from '../shared/protocol'

export type AppErrorCode = ErrorCode | 'offline'

/** Un errore previsto, da mostrare alla persona con `errorMessage`. */
export class AppError extends Error {
  constructor(readonly code: AppErrorCode) {
    super(code)
    this.name = 'AppError'
  }
}

const MESSAGES: Record<AppErrorCode, string> = {
  offline: 'Non c’è collegamento. Riprova tra qualche secondo.',
  not_allowed: 'Non puoi farlo.',
  wrong_phase: 'Non si può fare in questo momento della serata.',
  not_found: 'Non troviamo questa stanza. Controlla il codice.',
  name_taken: 'Questo nome è già usato. Scegline un altro, o rientra col tuo codice.',
  room_full: 'La stanza è al completo.',
  invalid: 'C’è qualcosa che non va in quello che hai inserito.',
  too_large: 'La storia è troppo lunga: accorcia qualche testo.',
  busy: 'C’è già una votazione, una difesa o un’accusa in corso.',
  no_character: 'Serve un personaggio assegnato.',
  request_pending: 'C’è già una richiesta in attesa.',
  cooldown: 'Aspetta un momento prima di chiedere ancora.',
  closed: 'Il tempo è scaduto.',
  bad_credentials: 'Non corrisponde. Controlla e riprova.',
  too_many_attempts: 'Troppi tentativi. Riprova tra 15 minuti.',
  not_owner: 'Questa stanza è di un altro organizzatore: serve la sua password.',
  password_taken: 'Questa password è già usata. Scegline un’altra.',
  not_configured: 'La password organizzatore non è ancora stata impostata sul server.',
}

export function errorMessage(error: unknown): string {
  return error instanceof AppError ? MESSAGES[error.code] : 'Qualcosa non ha funzionato. Riprova.'
}
