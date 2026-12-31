import { env } from 'cloudflare:workers'
import { evictDurableObject, runInDurableObject } from 'cloudflare:test'
import type { OrganizerChange } from '../shared/organizers'
import { call, newRoom, PASSWORD } from './test-support'

const json = (res: Response) => res.json() as Promise<Record<string, unknown>>
const manage = (change?: OrganizerChange, password = PASSWORD) => call('POST', '/organizers', { password, change })
const save = (name: string, password: string) => manage({ type: 'save', name, password })
const list = async () => (await json(await manage())).organizers as { id: string; name: string }[]
const login = (code: string, password: string) => call('POST', `/rooms/${code}/admin`, { password })
const create = async (password: string) => (await json(await call('POST', '/rooms', { password }))) as { code: string }

afterEach(async () => {
  for (const { id } of await list()) await manage({ type: 'remove', id })
})

describe('organizzatori', () => {
  it('ognuno crea e riapre le proprie stanze, non quelle degli altri', async () => {
    await save('Marta', 'password-di-marta')
    await save('Luca', 'password-di-luca')
    const [marta, luca] = [await create('password-di-marta'), await create('password-di-luca')]
    expect((await login(marta.code, 'password-di-marta')).status).toBe(200)
    const refused = await login(luca.code, 'password-di-marta')
    expect(refused.status).toBe(403)
    expect(await json(refused)).toEqual({ error: 'not_owner' })
    const mine = await newRoom()
    expect((await login(mine.code, 'password-di-marta')).status).toBe(403)
  })

  it('la password principale apre ogni stanza', async () => {
    await save('Marta', 'password-di-marta')
    const { code } = await create('password-di-marta')
    expect((await login(code, PASSWORD)).status).toBe(200)
  })

  it('solo la password principale gestisce gli altri, e le password non tornano mai indietro', async () => {
    const saved = await save('Marta', 'password-di-marta')
    expect(await json(saved)).toEqual({ organizers: [{ id: expect.any(String) as string, name: 'Marta' }] })
    expect((await manage(undefined, 'password-di-marta')).status).toBe(403)
    expect((await manage({ type: 'save', name: 'Eva', password: 'password-di-eva' }, 'password-di-marta')).status).toBe(403)
    expect((await manage(undefined, 'boh')).status).toBe(401)
    expect(await list()).toHaveLength(1)
  })

  it('l’archivio non contiene le password', async () => {
    await save('Marta', 'password-di-marta')
    const stored = await runInDurableObject(env.GATE.get(env.GATE.idFromName('gate')), (_, state) =>
      JSON.stringify([...state.storage.kv.list()]),
    )
    expect(stored).toContain('Marta')
    expect(stored).not.toContain('password-di-marta')
  })

  it('salvare un nome che c’è già ne cambia la password e gli lascia le stanze', async () => {
    await save('Marta', 'password-di-marta')
    const { code } = await create('password-di-marta')
    await save(' marta ', 'nuova-password')
    expect(await list()).toHaveLength(1)
    expect((await login(code, 'password-di-marta')).status).toBe(401)
    expect((await login(code, 'nuova-password')).status).toBe(200)
  })

  it('chi viene tolto non crea più stanze, ma le sue restano', async () => {
    await save('Marta', 'password-di-marta')
    const { code } = await create('password-di-marta')
    const [marta] = await list()
    await manage({ type: 'remove', id: marta!.id })
    expect((await call('POST', '/rooms', { password: 'password-di-marta' })).status).toBe(401)
    expect((await login(code, PASSWORD)).status).toBe(200)
  })

  it('rifiuta password già in uso, troppo corte e nomi vuoti', async () => {
    await save('Marta', 'password-di-marta')
    for (const taken of [PASSWORD, 'password-di-marta']) {
      const res = await save('Luca', taken)
      expect(res.status).toBe(409)
      expect(await json(res)).toEqual({ error: 'password_taken' })
    }
    expect((await save('Luca', 'corta')).status).toBe(400)
    expect((await save('  ', 'password-lunga')).status).toBe(400)
    expect((await save('Marta', 'password-di-marta')).status).toBe(200)
  })

  it('le stanze create prima sono dell’organizzatore principale', async () => {
    await save('Marta', 'password-di-marta')
    const { code } = await create('password-di-marta')
    const stub = env.ROOM.get(env.ROOM.idFromName(code))
    await runInDurableObject(stub, (_, state) => {
      state.storage.sql.exec("UPDATE room SET json = json_remove(json, '$.ownerId')")
    })
    await evictDurableObject(stub)
    expect((await login(code, 'password-di-marta')).status).toBe(403)
    expect((await login(code, PASSWORD)).status).toBe(200)
  })

  it('anche qui chi tira a indovinare viene bloccato', async () => {
    const ip = '10.7.7.7'
    for (let i = 0; i < 20; i++) expect((await call('POST', '/organizers', { password: 'no' }, ip)).status).toBe(401)
    expect((await call('POST', '/organizers', { password: PASSWORD }, ip)).status).toBe(429)
  })
})
