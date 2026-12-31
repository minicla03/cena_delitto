import { expect, test } from '@playwright/test'
import { assign, joinRoom, openPage, openRoom, section, start, vote, writeStory } from './table'

test('ricaricare, perdere la rete e cambiare telefono non fa perdere nulla', async ({ browser }) => {
  const { admin, code } = await openRoom(browser)
  await writeStory(admin)
  const [anna, bruno] = await Promise.all([
    joinRoom(browser, 'Pixel 7', code, 'Anna'),
    joinRoom(browser, 'Pixel 7', code, 'Bruno'),
  ])
  await assign(admin, { Anna: 'Contessa', Bruno: 'Cuoca' })
  await start(admin)

  await test.step('gli appunti si ritrovano da un altro telefono', async () => {
    await section(anna.page, 'Taccuino')
    await anna.page.getByLabel('I tuoi appunti su Cuoca').fill('mente sul vino')
    await anna.page.getByRole('group', { name: 'Per te Cuoca è' }).getByRole('button', { name: 'Colpevole' }).click()
    await section(anna.page, 'Storia')
    const other = await openPage(await browser.newContext())
    await other.goto(`/s/${code}`)
    await other.getByRole('button', { name: 'Sono già entrato, ho un codice' }).click()
    await other.getByLabel('Codice di rientro').fill(anna.rejoinCode)
    await other.getByRole('button', { name: 'Rientra' }).click()
    await section(other, 'Taccuino')
    await expect(other.getByLabel('I tuoi appunti su Cuoca')).toHaveValue('mente sul vino')
    await expect(other.getByRole('group', { name: 'Per te Cuoca è' }).getByRole('button', { name: 'Colpevole' })).toHaveAttribute('aria-pressed', 'true')
    await other.context().close()
  })

  await test.step('ricaricare durante il voto conserva scelta e tempo', async () => {
    await admin.getByRole('button', { name: 'Avvia una votazione' }).click()
    await expect(anna.page.getByText('per te: colpevole')).toBeVisible()
    await vote(anna, 'Cuoca')
    await expect(anna.page.getByText('Hanno votato 1 su 2')).toBeVisible()
    await anna.page.waitForTimeout(1500)
    await anna.page.reload()
    await expect(anna.page.getByRole('radio', { name: /Cuoca/ })).toBeChecked()
    await expect(anna.page.getByRole('timer')).toHaveText(/^0:5\d$/)
  })

  await test.step('chi perde la rete e torna a voto chiuso vede il risultato', async () => {
    // La pagina chiusa e riaperta equivale al telefono messo via durante il voto.
    await anna.page.goto('about:blank')
    await vote(bruno, 'Contessa')
    await expect(admin.getByRole('heading', { name: 'Tocca a Contessa difendersi' })).toBeVisible()
    await anna.page.goto(`/s/${code}`)
    await expect(anna.page.getByRole('heading', { name: 'Parità tra Contessa e Cuoca' })).toBeVisible()
  })

  await test.step('senza rete l’app lo dice e poi si ricollega da sola', async () => {
    await anna.page.getByRole('button', { name: 'Continua' }).click()
    await admin.getByRole('button', { name: 'Salta' }).click()
    await expect(anna.page.getByRole('dialog')).toHaveCount(0)
    await anna.context.setOffline(true)
    await anna.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(anna.page.getByText('Collegamento perso')).toBeVisible()
    await anna.context.setOffline(false)
    await expect(anna.page.getByText('Collegamento perso')).toHaveCount(0, { timeout: 15_000 })
  })
})
