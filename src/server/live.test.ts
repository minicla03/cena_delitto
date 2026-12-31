import { env } from 'cloudflare:workers'
import { evictDurableObject, runDurableObjectAlarm, runInDurableObject } from 'cloudflare:test'
import { FREE_PAGE } from '../shared/notebook'
import type { Character } from '../shared/story'
import { Phone } from './live-support'
import { call, join, newRoom } from './test-support'

const stubOf = (code: string) => env.ROOM.get(env.ROOM.idFromName(code))

const character = (id: string): Character => ({
  id, name: id, publicInfo: '', secrets: `segreto-${id}`, goal: '', costume: '', accusable: true, guilty: false,
})

/** Stanza in gioco con Anna/conte e Bruno/cuoca. */
async function table() {
  const { code, token } = await newRoom()
  const admin = await Phone.connect(code, token)
  const joined = { anna: await join(code, 'Anna'), bruno: await join(code, 'Bruno') }
  const anna = await Phone.connect(code, joined.anna.token)
  const bruno = await Phone.connect(code, joined.bruno.token)
  for (const id of ['conte', 'cuoca']) await admin.command({ type: 'character.save', character: character(id) })
  const [a, b] = admin.admin.players
  await admin.command({ type: 'player.assign', playerId: a!.id, characterId: 'conte' })
  await admin.command({ type: 'player.assign', playerId: b!.id, characterId: 'cuoca' })
  await admin.command({ type: 'game.start' })
  await bruno.until(() => bruno.player.me.sheet)
  return { code, admin, anna, bruno, joined }
}

describe('collegamento', () => {
  it('nessun dato prima di hello, e i comandi non valgono', async () => {
    const { code } = await newRoom()
    const phone = await Phone.open(code)
    phone.send({ type: 'command', id: '1', command: { type: 'game.start' } })
    await phone.until(() => phone.closed)
    expect(phone.closed).toBe(4401)
    expect(phone.received).toEqual([])
  })

  it('un token errato chiude con 4401', async () => {
    const { code } = await newRoom()
    const phone = await Phone.open(code)
    phone.send({ type: 'hello', token: 'falso' })
    await phone.until(() => phone.closed)
    expect(phone.closed).toBe(4401)
    expect(phone.received).toEqual([])
  })

  it('una stanza che non c’è più lo dice a chi si ricollega', async () => {
    const phone = await Phone.open('ZZZZZ2')
    await phone.until(() => phone.closed)
    expect(phone.closed).toBe(4410)
    expect((await call('GET', '/rooms/ZZZZZ2')).status).toBe(404)
  })

  it('chi è collegato si aggiorna alla disconnessione', async () => {
    const { admin, anna } = await table()
    expect(admin.admin.players.map((p) => p.online)).toEqual([true, true])
    anna.close()
    await admin.until(() => !admin.admin.players[0]!.online)
  })
})

describe('gioco in diretta', () => {
  it('un comando aggiorna tutti, ognuno con la propria vista', async () => {
    const { anna, bruno } = await table()
    expect(anna.player.me.sheet?.secrets).toBe('segreto-conte')
    expect(bruno.player.me.sheet?.secrets).toBe('segreto-cuoca')
    expect(JSON.stringify(anna.received)).not.toContain('segreto-cuoca')
  })

  it('un comando non valido è rifiutato e la connessione resta aperta', async () => {
    const { anna, admin } = await table()
    expect(await anna.command({ type: 'game.start' })).toBe('not_allowed')
    expect(await admin.command({ type: 'boh' })).toBe('invalid')
    anna.send('non json')
    expect(await anna.command({ type: 'vote.request' })).toBeNull()
  })

  it('alla scadenza il voto si chiude da solo e avvisa tutti', async () => {
    const { code, admin, anna, bruno } = await table()
    await admin.command({ type: 'vote.start' })
    await anna.command({ type: 'vote.cast', characterId: 'cuoca' })
    await runInDurableObject(stubOf(code), async (_, state) => {
      const { room } = state.storage.sql.exec<{ room: string }>('SELECT json AS room FROM room').one()
      const data = JSON.parse(room) as { activity: { endsAt: number } }
      data.activity.endsAt = Date.now() - 1
      state.storage.sql.exec('UPDATE room SET json = ?', JSON.stringify(data))
    })
    await evictDurableObject(stubOf(code))
    expect(await runDurableObjectAlarm(stubOf(code))).toBe(true)
    await bruno.until(() => bruno.player.pastVotes.length === 1)
    expect(bruno.player.activity).toMatchObject({ kind: 'defense', characterId: 'cuoca' })
  })

  it('una stanza creata prima del colpo di scena continua a funzionare', async () => {
    const { code, admin, anna } = await table()
    await runInDurableObject(stubOf(code), (_, state) => {
      state.storage.sql.exec("UPDATE room SET json = json_remove(json, '$.blackout')")
    })
    await evictDurableObject(stubOf(code))
    expect(await anna.command({ type: 'vote.request' })).toBeNull()
    expect(anna.player.blackout).toBeNull()
    expect(await admin.command({ type: 'blackout.start', text: 'Buio.' })).toBeNull()
    await anna.until(() => anna.player.blackout?.text === 'Buio.')
  })

  it('dopo il riposo del server stato e connessioni funzionano ancora', async () => {
    const { code, admin, anna } = await table()
    await evictDurableObject(stubOf(code))
    expect(await anna.command({ type: 'vote.request' })).toBeNull()
    await admin.until(() => admin.admin.requestedBy)
    expect(admin.admin.players.map((p) => p.online)).toEqual([true, true])
  })

  it('un giocatore rimosso è scollegato e il suo token non vale più', async () => {
    const { code, admin, anna, joined } = await table()
    await admin.command({ type: 'player.remove', playerId: anna.player.me.id })
    await anna.until(() => anna.closed)
    expect(anna.closed).toBe(4403)
    const again = await Phone.open(code)
    again.send({ type: 'hello', token: joined.anna.token })
    await again.until(() => again.closed)
    expect(again.closed).toBe(4401)
  })
})

describe('appunti', () => {
  it('si ritrovano da un altro telefono e l’admin non li riceve', async () => {
    const { code, admin, anna, bruno, joined } = await table()
    anna.send({ type: 'note', id: 'n', characterId: 'cuoca', text: 'mente sul vino' })
    await anna.command({ type: 'vote.request' })
    const res = await call('POST', `/rooms/${code}/rejoin`, { rejoinCode: joined.anna.rejoinCode })
    const { token } = (await res.json()) as { token: string }
    const second = await Phone.connect(code, token)
    await second.until(() => second.notes)
    expect(second.notes).toEqual({ cuoca: { text: 'mente sul vino', mark: null } })
    for (const other of [admin, bruno]) expect(JSON.stringify(other.received)).not.toContain('mente sul vino')
  })

  it('ogni appunto salvato è confermato', async () => {
    const { anna } = await table()
    anna.send({ type: 'note', id: 'nota-1', characterId: 'cuoca', text: 'mente' })
    await anna.until(() => anna.received.some((m) => m.type === 'ack' && m.id === 'nota-1'))
  })

  it('un appunto troppo lungo è ignorato senza perdere il precedente', async () => {
    const { code, anna, joined } = await table()
    anna.send({ type: 'note', id: 'n', characterId: 'cuoca', text: 'breve' })
    anna.send({ type: 'note', id: 'n', characterId: 'cuoca', text: 'x'.repeat(2001) })
    await anna.command({ type: 'vote.request' })
    const second = await Phone.connect(code, joined.anna.token)
    await second.until(() => second.notes)
    expect(second.notes).toEqual({ cuoca: { text: 'breve', mark: null } })
  })

  it('sospetto e testo si salvano ciascuno per conto proprio, e il sospetto si toglie', async () => {
    const { code, anna, joined } = await table()
    anna.send({ type: 'note', id: 'n1', characterId: 'cuoca', text: 'mente' })
    anna.send({ type: 'note', id: 'n2', characterId: 'cuoca', mark: 'suspect' })
    anna.send({ type: 'note', id: 'n3', characterId: 'conte', mark: 'innocent' })
    anna.send({ type: 'note', id: 'n4', characterId: 'conte', mark: null })
    await anna.until(() => anna.received.some((m) => m.type === 'ack' && m.id === 'n4'))
    const second = await Phone.connect(code, joined.anna.token)
    await second.until(() => second.notes)
    expect(second.notes).toEqual({ cuoca: { text: 'mente', mark: 'suspect' }, conte: { text: '', mark: null } })
  })

  it('la pagina libera si salva, un personaggio inesistente no', async () => {
    const { code, anna, joined } = await table()
    anna.send({ type: 'note', id: 'n1', characterId: FREE_PAGE, text: 'è stato il vino' })
    anna.send({ type: 'note', id: 'n2', characterId: 'fantasma', text: 'buh' })
    await anna.until(() => anna.received.some((m) => m.type === 'ack' && m.id === 'n2'))
    const second = await Phone.connect(code, joined.anna.token)
    await second.until(() => second.notes)
    expect(second.notes).toEqual({ [FREE_PAGE]: { text: 'è stato il vino', mark: null } })
  })

  it('una stanza creata prima dei sospetti conserva gli appunti e ne accetta di nuovi', async () => {
    const { code, anna, joined } = await table()
    anna.send({ type: 'note', id: 'n1', characterId: 'cuoca', text: 'mente' })
    await anna.until(() => anna.received.some((m) => m.type === 'ack' && m.id === 'n1'))
    await runInDurableObject(stubOf(code), (_, state) => {
      state.storage.sql.exec('ALTER TABLE notes DROP COLUMN mark')
    })
    await evictDurableObject(stubOf(code))
    const second = await Phone.connect(code, joined.anna.token)
    await second.until(() => second.notes)
    expect(second.notes).toEqual({ cuoca: { text: 'mente', mark: null } })
    second.send({ type: 'note', id: 'n2', characterId: 'cuoca', mark: 'doubt' })
    await second.until(() => second.received.some((m) => m.type === 'ack' && m.id === 'n2'))
    const third = await Phone.connect(code, joined.anna.token)
    await third.until(() => third.notes)
    expect(third.notes).toEqual({ cuoca: { text: 'mente', mark: 'doubt' } })
  })
})

describe('pulizia', () => {
  const DAY = 24 * 60 * 60 * 1000

  /** Finge che l'ultima modifica risalga a un certo numero di giorni fa. */
  const age = (code: string, days: number) =>
    runInDurableObject(stubOf(code), (_, state) => {
      state.storage.sql.exec("UPDATE room SET json = json_set(json, '$.updatedAt', ?)", Date.now() - days * DAY)
    })
  const alarmOf = (code: string) => runInDurableObject(stubOf(code), (_, state) => state.storage.getAlarm())
  const statusOf = async (code: string) => (await call('GET', `/rooms/${code}`)).status

  it('una stanza ferma da 90 giorni si cancella, una da 89 no', async () => {
    const [old, recent] = [await newRoom(), await newRoom()]
    await age(old.code, 90)
    await age(recent.code, 89)
    expect(await runDurableObjectAlarm(stubOf(old.code))).toBe(true)
    expect(await runDurableObjectAlarm(stubOf(recent.code))).toBe(true)
    expect(await statusOf(old.code)).toBe(404)
    expect(await alarmOf(old.code)).toBeNull()
    expect(await statusOf(recent.code)).toBe(200)
    const inOneDay = (await alarmOf(recent.code))! - Date.now()
    expect(Math.abs(inOneDay - DAY)).toBeLessThan(10_000)
  })

  it('l’ingresso di un giocatore conta come attività', async () => {
    const { code } = await newRoom()
    await age(code, 89)
    await join(code, 'Anna')
    expect((await alarmOf(code))! - Date.now()).toBeGreaterThan(89 * DAY)
  })

  it('un alarm di gioco non cancella la stanza', async () => {
    const { code, admin } = await table()
    await admin.command({ type: 'vote.start' })
    expect((await alarmOf(code))! - Date.now()).toBeLessThanOrEqual(60_000)
    expect(await runDurableObjectAlarm(stubOf(code))).toBe(true)
    expect(await statusOf(code)).toBe(200)
  })
})

describe('eliminazione della stanza', () => {
  it('solo l’admin la elimina, e tutti vengono scollegati', async () => {
    const { code, admin, anna } = await table()
    expect(await anna.command({ type: 'room.delete' })).toBe('not_allowed')
    admin.send(JSON.stringify({ type: 'command', id: 'fine', command: { type: 'room.delete' } }))
    await anna.until(() => anna.closed)
    expect(anna.closed).toBe(4410)
    expect((await call('GET', `/rooms/${code}`)).status).toBe(404)
  })
})
