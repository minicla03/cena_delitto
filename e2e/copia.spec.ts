import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import { openRoom, section, SECRETS, SOLUTION, writeStory } from './table'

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
