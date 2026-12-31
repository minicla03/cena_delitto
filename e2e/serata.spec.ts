import { expect, test } from '@playwright/test'
import { assign, joinRoom, launchIphone, openRoom, section, SECRETS, SOLUTION, start, vote, writeStory } from './table'

test('una serata intera, dalla stanza alla rivelazione', async ({ browser }) => {
  const iphone = await launchIphone()
  const { admin, code } = await openRoom(browser)
  await writeStory(admin)

  const [anna, bruno, carla] = await Promise.all([
    joinRoom(iphone, 'iPhone 13', code, 'Anna'),
    joinRoom(browser, 'Pixel 7', code, 'Bruno'),
    joinRoom(browser, 'Pixel 7', code, 'Carla'),
  ])
  await assign(admin, { Anna: 'Contessa', Bruno: 'Cuoca', Carla: 'Medico' })
  await section(anna.page, 'Personaggio')
  await expect(anna.page.getByText('Il regista non ti ha ancora assegnato')).toBeVisible()
  await start(admin)

  await test.step('il sipario apre il primo atto e porta tutti alla storia', async () => {
    for (const { page } of [anna, bruno, carla])
      await expect(page.getByRole('dialog', { name: 'Comincia un nuovo atto' })).toContainText('Il brindisi')
    for (const { page } of [anna, bruno, carla]) await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(anna.page.getByText('testo Il brindisi')).toBeVisible()
    await anna.page.reload()
    await expect(anna.page.getByText('testo Il brindisi')).toBeVisible()
    await expect(anna.page.getByRole('dialog')).toHaveCount(0, { timeout: 1 })
  })

  await test.step('ognuno apre la propria busta', async () => {
    await section(anna.page, 'Personaggio')
    await anna.page.getByRole('button', { name: 'Rompi il sigillo' }).click()
    await expect(anna.page.getByText(SECRETS.Contessa)).toBeVisible()
  })

  await test.step('un indizio privato arriva solo al destinatario', async () => {
    await admin.getByRole('button', { name: 'Sblocca Guanto bruciato' }).click()
    await section(carla.page, 'Indizi')
    await expect(carla.page.getByText('Nuovo, solo per te')).toBeVisible()
    await section(bruno.page, 'Indizi')
    await expect(bruno.page.getByText('Ancora nessun indizio')).toBeVisible()
  })

  await test.step('colpo di scena: buio per tutti, sorpresa al ritorno della luce', async () => {
    await admin.getByLabel('Frase sullo schermo nero').fill('Un urlo dal giardino.')
    await admin.getByRole('button', { name: 'Spegni le luci' }).click()
    await admin.getByRole('button', { name: 'Spegni', exact: true }).click()
    for (const { page } of [anna, bruno, carla])
      await expect(page.getByRole('dialog', { name: 'Le luci sono spente' })).toContainText('Un urlo dal giardino.')
    await admin.getByRole('button', { name: 'Sblocca Orologio fermo' }).click()
    await admin.getByRole('button', { name: 'Riaccendi le luci' }).click()
    for (const { page } of [anna, bruno, carla]) await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(bruno.page.getByText('dettaglio Orologio fermo')).toBeVisible()
  })

  await test.step('un giocatore chiede il voto e il più votato si difende', async () => {
    await anna.page.getByRole('button', { name: 'Chiedi una votazione' }).click()
    await expect(anna.page.getByRole('button', { name: 'Richiesta inviata al regista' })).toBeDisabled()
    await expect(admin.getByRole('alert')).toContainText('Anna chiede una votazione')
    await admin.getByRole('button', { name: /^Avvia, 60 s/ }).click()
    await expect(anna.page.getByRole('timer')).toHaveText(/^(1:00|0:5\d)$/)
    await expect(anna.page.getByRole('radio')).toHaveCount(2)
    await vote(anna, 'Cuoca')
    await vote(carla, 'Cuoca')
    await vote(bruno, 'Medico')
    for (const { page } of [anna, bruno, carla]) {
      await expect(page.getByRole('heading', { name: 'I sospetti cadono su Cuoca' })).toBeVisible()
      await page.getByRole('button', { name: 'Continua' }).click()
    }
    await admin.getByRole('button', { name: 'Avvia la difesa' }).click()
    await expect(bruno.page.getByRole('heading', { name: 'Tocca a te: difenditi' })).toBeVisible()
    await expect(anna.page.getByRole('heading', { name: 'Si difende Cuoca' })).toBeVisible()
    await admin.getByRole('button', { name: 'Termina ora' }).click()
    await expect(bruno.page.getByRole('dialog')).toHaveCount(0)
  })

  await test.step('accusa finale', async () => {
    await admin.getByRole('button', { name: 'Avvia l’accusa finale' }).click()
    await admin.getByRole('button', { name: 'Avvia', exact: true }).click()
    await vote(anna, 'Cuoca')
    await anna.page.getByLabel('Movente').fill('gelosia')
    await vote(bruno, 'Medico')
    await vote(carla, 'Contessa')
    for (const { page } of [anna, bruno, carla]) await page.getByRole('button', { name: 'Conferma' }).click()
    await expect(anna.page.getByRole('heading', { name: 'Le accuse sono raccolte' })).toBeVisible()
  })

  await test.step('fino a qui nessun telefono ha ricevuto segreti altrui', () => {
    const own = { Contessa: anna, Cuoca: bruno, Medico: carla }
    for (const [character, phone] of Object.entries(own)) {
      const everything = phone.received.join('\n')
      expect(everything).toContain(SECRETS[character as keyof typeof SECRETS])
      for (const [other, secret] of Object.entries(SECRETS))
        if (other !== character) expect(everything).not.toContain(secret)
      expect(everything).not.toContain(SOLUTION)
      expect(everything).not.toContain('guilty')
      expect(everything).not.toContain('Il buio')
      if (character !== 'Medico') expect(everything).not.toContain('Guanto bruciato')
      if (character !== 'Contessa') expect(everything).not.toContain('gelosia')
    }
  })

  await test.step('la verità', async () => {
    await admin.getByRole('button', { name: 'Rivela la soluzione' }).click()
    await admin.getByRole('button', { name: 'Rivela a tutti' }).click()
    for (const { page } of [anna, bruno, carla]) {
      await expect(page.getByText(SOLUTION)).toBeVisible()
      await expect(page.getByRole('listitem').filter({ hasText: 'Ha indovinato' })).toHaveText(/Anna/)
    }
  })
  await iphone.close()
})
