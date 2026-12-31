import { env } from 'cloudflare:workers'
import { verifyOrganizer } from './credentials'

describe('password organizzatore', () => {
  it('senza password configurata non apre mai', async () => {
    expect(await verifyOrganizer('', undefined)).toBe('not_configured')
    expect(await verifyOrganizer('', '')).toBe('not_configured')
    expect(await verifyOrganizer('x', env.ORGANIZER_PASSWORD)).toBe('bad_credentials')
    expect(await verifyOrganizer('prova-segreta', env.ORGANIZER_PASSWORD)).toBe('ok')
  })
})
