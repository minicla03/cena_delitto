import { devices, expect, webkit, type Browser, type BrowserContext, type Page } from '@playwright/test'

export const PASSWORD = 'prova-e2e'
export const SECRETS = { Contessa: 'segreto-contessa', Cuoca: 'segreto-cuoca', Medico: 'segreto-medico' }
export const SOLUTION = 'soluzione-segretissima'

type CharacterName = keyof typeof SECRETS

/** Il telefono di un giocatore, con tutto ciò che ha ricevuto dal server. */
export interface Phone {
  page: Page
  context: BrowserContext
  received: string[]
  rejoinCode: string
}

/** Una pagina che ha già visto la schermata iniziale: la prova `apertura.spec.ts`. */
export async function openPage(context: BrowserContext): Promise<Page> {
  await context.addInitScript(() => sessionStorage.setItem('cena:apertura', '1'))
  return context.newPage()
}

export async function openRoom(browser: Browser): Promise<{ admin: Page; code: string }> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } })
  const admin = await openPage(context)
  await admin.goto('/nuova')
  await admin.getByLabel('Password organizzatore').fill(PASSWORD)
  await admin.getByRole('button', { name: 'Crea la stanza' }).click()
  await admin.waitForURL(/\/regia$/)
  return { admin, code: /\/s\/(\w{6})\//.exec(admin.url())![1]! }
}

export async function writeStory(admin: Page): Promise<void> {
  await admin.getByLabel('Titolo della serata').fill('Delitto a Villa Corvina')
  await admin.getByLabel('Introduzione').fill('Una sera di pioggia.')
  await admin.getByLabel('Soluzione').fill(SOLUTION)

  const opened = admin.locator('details[open]').last()
  for (const [name, secret] of Object.entries(SECRETS)) {
    await admin.getByRole('button', { name: 'Aggiungi personaggio' }).click()
    await expect(opened.getByLabel('Nome')).toHaveValue('')
    await opened.getByLabel('Nome').fill(name)
    await opened.getByLabel('Segreti').fill(secret)
    if (name === 'Cuoca') await opened.getByLabel('È colpevole').check()
    await expect(opened.getByRole('status')).toHaveText('Salvato')
    await opened.locator('summary').click()
  }
  for (const title of ['Il brindisi', 'Il buio']) {
    await admin.getByRole('button', { name: 'Aggiungi atto' }).click()
    await opened.getByLabel('Titolo').fill(title)
    await opened.getByLabel(/Testo che tutti/).fill(`testo ${title}`)
    await expect(opened.getByRole('status')).toHaveText('Salvato')
    await opened.locator('summary').click()
  }
  for (const [title, recipient] of [['Orologio fermo', null], ['Guanto bruciato', 'Medico']] as const) {
    await admin.getByRole('button', { name: 'Aggiungi indizio' }).click()
    await opened.getByLabel('Titolo').fill(title)
    await opened.getByLabel('Testo').fill(`dettaglio ${title}`)
    await opened.getByLabel('Atto').selectOption({ label: 'Il brindisi' })
    if (recipient) {
      await opened.getByLabel('Solo alcuni personaggi').check()
      await opened.getByLabel(recipient).check()
    }
    await expect(opened.getByRole('status')).toHaveText('Salvato')
    await opened.locator('summary').click()
  }
}

export async function joinRoom(browser: Browser, device: string, code: string, name: string): Promise<Phone> {
  const context = await browser.newContext({ ...devices[device], baseURL: 'http://localhost:8788', locale: 'it-IT' })
  const page = await openPage(context)
  const received: string[] = []
  page.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => received.push(String(payload))))
  await page.goto(`/s/${code}`)
  await page.getByLabel('Il tuo nome').fill(name)
  await page.getByRole('button', { name: 'Entra', exact: true }).click()
  const rejoinCode = await page.getByText(/^\d{6}$/).innerText()
  await page.getByRole('button', { name: 'Vai al gioco' }).click()
  await expect(page.getByRole('navigation')).toBeVisible()
  return { page, context, received, rejoinCode }
}

export async function assign(admin: Page, cast: Record<string, CharacterName>): Promise<void> {
  await section(admin, 'Giocatori')
  for (const [player, character] of Object.entries(cast)) {
    await admin.getByLabel(`Personaggio di ${player}`).selectOption({ label: character })
    await expect(admin.getByLabel(`Personaggio di ${player}`).locator('option:checked')).toHaveText(character)
  }
}

export async function start(admin: Page): Promise<void> {
  await section(admin, 'Regia')
  await admin.getByRole('button', { name: 'Inizia la serata' }).click()
  await admin.getByRole('button', { name: 'Inizia', exact: true }).click()
  await expect(admin.getByRole('heading', { name: 'Il brindisi' })).toBeVisible()
}

export const section = (page: Page, name: string) => page.getByRole('navigation').getByRole('button', { name }).click()

export const vote = async (phone: Phone, name: CharacterName) => {
  // Non `check()`: l'ultimo voto chiude la votazione e la casella sparisce prima di poterla rileggere.
  await phone.page.getByRole('radio', { name }).click()
}

export const launchIphone = () => webkit.launch()
