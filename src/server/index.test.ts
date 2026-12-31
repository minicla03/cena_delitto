import { exports } from 'cloudflare:workers'

describe('server', () => {
  it('risponde allo stato di salute', async () => {
    const res = await exports.default.fetch('https://x/api/health')
    expect(await res.json()).toEqual({ ok: true })
  })

  it('risponde 404 JSON alle API sconosciute', async () => {
    const res = await exports.default.fetch('https://x/api/boh')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'not_found' })
  })
})
