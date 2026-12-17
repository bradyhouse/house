import { test, expect, type Page } from '@playwright/test'

const tiles = (page: Page) => page.locator('.vadli-tile')
const created = async (page: Page) => Number((await page.getByTestId('created').textContent())!.replace('×', ''))

test('the control renders inside the Angular page, once', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect(page.locator('.vadli-heading')).toHaveText("Hetal & Brady's Wedding")
  await expect(page.locator('.vadli-subheading')).toContainText('September 19, 2026')
  await expect(page.locator('.vadli-count')).toHaveText('40 photos')
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1)
  await expect(page.locator('.vadli-menu')).toHaveCount(1)
  await expect.poll(() => created(page)).toBe(1)
  await page.waitForTimeout(600) // let the first frame settle for a stable thumbnail
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

test('live inputs update the running control without restarting it', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect.poll(() => created(page)).toBe(1)
  await page.getByTestId('title-input').fill('Our album')
  await expect(page.locator('.vadli-heading')).toHaveText('Our album')
  await page.getByRole('group', { name: 'View' }).getByRole('button', { name: 'Contact sheet' }).click() // the page's own button (the control has an icon of the same name)
  await expect(page.locator('.vadli')).toHaveClass(/vadli--sheet/)
  await page.getByRole('checkbox', { name: 'Footer links' }).uncheck()
  await expect(page.locator('.vadli-menu-about')).toBeHidden()
  expect(await created(page)).toBe(1) // none of that started the control over
})

test('a structural input starts the control over', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.vadli-count')).toHaveText('40 photos')
  await expect.poll(() => created(page)).toBe(1)
  await page.getByTestId('count-select').selectOption('80')
  await expect(page.locator('.vadli-count')).toHaveText('80 photos')
  await expect.poll(() => created(page)).toBe(2)
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1) // the old one was cleaned up
})

test('outputs come back into Angular, and vadli() drives the control', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await page.getByTestId('pick3').click()
  await expect(page.getByTestId('picks')).toHaveText('3') // the selectionChange output re-rendered the page
  await expect(page.locator('.vadli-tb-picks')).toBeVisible()
  await page.getByTestId('open-first').click()
  await expect(page.getByTestId('log')).toContainText('opened Sample 1')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('log')).toContainText('closed')
  await page.getByRole('button', { name: 'Clear picks' }).click()
  await expect(page.getByTestId('picks')).toHaveText('0')
})
