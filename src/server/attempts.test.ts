import { isBlocked, recordFailure, type Attempts } from './attempts'

const MINUTE = 60_000

describe('tentativi', () => {
  const failures = (count: number, now: number) => {
    let attempts: Attempts = {}
    for (let i = 0; i < count; i++) attempts = recordFailure(attempts, 'ip', now)
    return attempts
  }

  it('blocca al ventesimo errore', () => {
    expect(isBlocked(failures(19, 0), 'ip', 0)).toBe(false)
    expect(isBlocked(failures(20, 0), 'ip', 0)).toBe(true)
  })

  it('sblocca dopo 15 minuti dal primo errore e dimentica i vecchi', () => {
    const attempts = failures(20, 0)
    expect(isBlocked(attempts, 'ip', 15 * MINUTE - 1)).toBe(true)
    expect(isBlocked(attempts, 'ip', 15 * MINUTE)).toBe(false)
    expect(Object.keys(recordFailure(attempts, 'altro', 15 * MINUTE))).toEqual(['altro'])
  })
})
