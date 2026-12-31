import { devices, expect, test } from '@playwright/test'

test('un tocco accende la candela, poi si entra', async ({ browser }) => {
  const page = await (await browser.newContext(devices['Pixel 7'])).newPage()
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await page.goto('/')
  const line = page.getByText('Stasera qualcuno mente.')
  await expect(line).toBeHidden()
  await page.getByText('Tocca per accendere la candela').tap()
  await expect(line).toBeVisible()
  await expect(line).toHaveCount(0)
  await page.getByLabel('Codice della stanza').fill('ABC234')
  await page.reload()
  await expect(page.getByText('Tocca per accendere la candela')).toHaveCount(0)
  expect(errors).toEqual([])
})
