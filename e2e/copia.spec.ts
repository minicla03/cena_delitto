import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openPage, openRoom, PASSWORD, section, SECRETS, SOLUTION, writeStory } from './table'

test('chi organizza esce e ritrova la storia, qui e da un altro dispositivo', async ({ browser }) => {
  const { admin, code } = await openRoom(browser)
  await admin.getByLabel('Titolo della serata').fill('Delitto a Villa Corvina')
  await expect(admin.getByRole('main').getByRole('status')).toHaveText('Salvato')
  await admin.goto('/')
  await admin.getByRole('button', { name: /Delitto a Villa Corvina/ }).click()
  await expect(admin.getByLabel('Titolo della serata')).toHaveValue('Delitto a Villa Corvina')

  const other = await openPage(await browser.newContext())
  await other.goto('/')
  await expect(other.getByRole('heading', { name: 'Le tue stanze' })).toHaveCount(0)
  await other.goto(`/s/${code}`)
  await other.getByRole('button', { name: 'Sono l’organizzatore' }).click()
  await other.getByLabel('Password organizzatore').fill(PASSWORD)
  await other.getByRole('button', { name: 'Entra come regista' }).click()
  await expect(other.getByLabel('Titolo della serata')).toHaveValue('Delitto a Villa Corvina')
})

test('un altro organizzatore ha la sua password e solo le sue stanze', async ({ browser }) => {
  const { admin, code } = await openRoom(browser)
  await admin.goto('/nuova')
  await admin.getByRole('button', { name: 'Altri organizzatori' }).click()
  await admin.getByLabel('Password organizzatore').fill(PASSWORD)
  await admin.getByRole('button', { name: 'Continua' }).click()
  await admin.getByLabel('Nome').fill('Marta')
  await admin.getByLabel('La sua password').fill('password-di-marta')
  await admin.getByRole('button', { name: 'Salva' }).click()
  await expect(admin.getByText('Fatto: Marta può creare le sue stanze.')).toBeVisible()

  const marta = await openPage(await browser.newContext())
  const enter = async (button: string) => {
    await marta.getByLabel('Password organizzatore').fill('password-di-marta')
    await marta.getByRole('button', { name: button }).click()
  }
  await marta.goto(`/s/${code}/regia/accesso`)
  await enter('Entra come regista')
  await expect(marta.getByText('Questa stanza è di un altro organizzatore')).toBeVisible()
  await marta.goto('/nuova')
  await enter('Crea la stanza')
  await expect(marta.getByLabel('Titolo della serata')).toBeVisible()
})

test('la storia si scarica da una stanza e si carica in un’altra', async ({ browser }) => {
  const { admin } = await openRoom(browser)
  await writeStory(admin)
  const downloading = admin.waitForEvent('download')
  await admin.getByRole('button', { name: 'Scarica una copia' }).click()
  const file = await downloading
  expect(file.suggestedFilename()).toBe('delitto-a-villa-corvina.json')
  const text = await readFile(await file.path(), 'utf8')
  for (const secret of [...Object.values(SECRETS), SOLUTION]) expect(text).toContain(secret)

  const { admin: next } = await openRoom(browser)
  await next.getByLabel('Carica una storia').setInputFiles({ name: 'storia.json', mimeType: 'application/json', buffer: Buffer.from(text) })
  await next.getByRole('button', { name: 'Sostituisci' }).click()
  await expect(next.getByLabel('Titolo della serata')).toHaveValue('Delitto a Villa Corvina')
  await expect(next.getByText('Guanto bruciato', { exact: true })).toBeVisible()

  await section(next, 'Regia')
  await expect(next.getByText('Copia della storia')).toBeHidden()
})
