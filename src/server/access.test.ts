import { env } from 'cloudflare:workers'
import { runInDurableObject } from 'cloudflare:test'
import { call, join, newRoom, PASSWORD } from './test-support'

const body = (res: Response) => res.json() as Promise<Record<string, string>>

describe('creazione della stanza', () => {
  it('rifiuta la password sbagliata', async () => {
    const res = await call('POST', '/rooms', { password: 'boh' })
    expect(res.status).toBe(401)
    expect(await body(res)).toEqual({ error: 'bad_credentials' })
  })

  it('crea una stanza con un codice senza caratteri ambigui', async () => {
    const res = await call('POST', '/rooms', { password: PASSWORD })
    expect(res.status).toBe(201)
    const { code, token } = await body(res)
    expect(code).toMatch(/^[A-HJKMNP-Z2-9]{6}$/)
    expect(token?.length).toBeGreaterThanOrEqual(43)
  })

  it('un corpo non valido dà 400', async () => {
    expect((await call('POST', '/rooms', 'non json')).status).toBe(400)
    expect((await call('POST', '/rooms', { password: 7 })).status).toBe(400)
  })
})

describe('esistenza della stanza', () => {
  it('trova la stanza anche col codice minuscolo', async () => {
    const { code } = await newRoom()
    const res = await call('GET', `/rooms/${code.toLowerCase()}`)
    expect(res.status).toBe(200)
    expect(await body(res)).toEqual({ code, title: '' })
  })

  it('un codice inesistente dà 404 senza creare archivi', async () => {
    expect((await call('GET', '/rooms/ZZZZZZ')).status).toBe(404)
    expect((await call('POST', '/rooms/ZZZZZZ/players', { name: 'Anna' })).status).toBe(404)
    const stub = env.ROOM.get(env.ROOM.idFromName('ZZZZZZ'))
    const tables = await runInDurableObject(stub, (_, state) =>
      state.storage.sql.exec("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('room','notes')").toArray(),
    )
    expect(tables).toEqual([])
  })

  it('un codice malformato dà 404', async () => {
    expect((await call('GET', '/rooms/ABC')).status).toBe(404)
    expect((await call('GET', '/rooms/ABCDE0')).status).toBe(404)
  })
})

describe('ingresso dei giocatori', () => {
  it('dà un token e un codice di rientro di 6 cifre', async () => {
    const { code } = await newRoom()
    const res = await call('POST', `/rooms/${code}/players`, { name: 'Anna' })
    expect(res.status).toBe(201)
    expect((await body(res)).rejoinCode).toMatch(/^\d{6}$/)
  })

  it('rifiuta un nome già usato', async () => {
    const { code } = await newRoom()
    await join(code, 'Anna')
    const res = await call('POST', `/rooms/${code}/players`, { name: 'anna' })
    expect(res.status).toBe(409)
    expect(await body(res)).toEqual({ error: 'name_taken' })
  })

  it('due ingressi simultanei con lo stesso nome non creano doppioni', async () => {
    const { code } = await newRoom()
    const all = await Promise.all([1, 2, 3].map(() => call('POST', `/rooms/${code}/players`, { name: 'Anna' })))
    expect(all.map((r) => r.status).sort()).toEqual([201, 409, 409])
  })

  it('rientra col codice giusto, con un token nuovo', async () => {
    const { code } = await newRoom()
    const first = await join(code, 'Anna')
    const res = await call('POST', `/rooms/${code}/rejoin`, { rejoinCode: first.rejoinCode })
    expect(res.status).toBe(200)
    expect((await body(res)).token).not.toBe(first.token)
  })
})

describe('codici di rientro tirati a indovinare', () => {
  const guess = (code: string, ip: string) => call('POST', `/rooms/${code}/rejoin`, { rejoinCode: 'errato' }, ip)

  it('cambiare indirizzo nella stessa rete IPv6 non aggira il limite', async () => {
    const { code } = await newRoom()
    for (let i = 1; i <= 20; i++) expect((await guess(code, `2001:db8:0:7::${i}`)).status).toBe(401)
    expect((await guess(code, '2001:db8:0:7::ff')).status).toBe(429)
  })

  it('una stanza si protegge anche da molti indirizzi, senza bloccare le altre', async () => {
    const [target, other] = [await newRoom(), await newRoom()]
    for (let i = 1; i <= 60; i++) expect((await guess(target.code, `198.51.100.${i}`)).status).toBe(401)
    expect((await guess(target.code, '198.51.100.99')).status).toBe(429)
    expect((await guess(other.code, '198.51.100.99')).status).toBe(401)
  })
})

describe('rientro dell’admin', () => {
  it('richiede la password organizzatore', async () => {
    const { code, token } = await newRoom()
    expect((await call('POST', `/rooms/${code}/admin`, { password: 'boh' })).status).toBe(401)
    const res = await call('POST', `/rooms/${code}/admin`, { password: PASSWORD })
    expect(res.status).toBe(200)
    expect((await body(res)).token).not.toBe(token)
  })
})

describe('limite di tentativi', () => {
  it('dopo 20 password errate blocca quell’indirizzo, non gli altri', async () => {
    const ip = '10.9.9.9'
    for (let i = 0; i < 20; i++) expect((await call('POST', '/rooms', { password: 'no' }, ip)).status).toBe(401)
    const blocked = await call('POST', '/rooms', { password: PASSWORD }, ip)
    expect(blocked.status).toBe(429)
    expect(await body(blocked)).toEqual({ error: 'too_many_attempts' })
    expect((await call('POST', '/rooms', { password: PASSWORD })).status).toBe(201)
  })

  it('dopo 20 codici di rientro errati blocca quell’indirizzo', async () => {
    const { code } = await newRoom()
    const { rejoinCode } = await join(code, 'Anna')
    const wrong = rejoinCode === '000000' ? '000001' : '000000'
    const ip = '10.8.8.8'
    for (let i = 0; i < 20; i++)
      expect((await call('POST', `/rooms/${code}/rejoin`, { rejoinCode: wrong }, ip)).status).toBe(401)
    expect((await call('POST', `/rooms/${code}/rejoin`, { rejoinCode }, ip)).status).toBe(429)
  })
})
