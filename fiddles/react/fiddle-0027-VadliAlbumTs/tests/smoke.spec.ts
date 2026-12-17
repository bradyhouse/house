import { test, expect, type Page } from '@playwright/test'

const tiles = (page: Page) => page.locator('.vadli-tile')
const created = async (page: Page) => Number((await page.getByTestId('created').textContent())!.replace('×', ''))

// The photos are real pictures fetched over the network (the ImageCloud fiddle's photo-album.json): wait until some have loaded.
const picturesLoaded = (page: Page) =>
  expect
    .poll(() => page.locator('.vadli-tile img').evaluateAll((els) => els.length > 0 && (els as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0)), { timeout: 25_000 })
    .toBe(true)

test('the photos come from the ImageCloud JSON feed, once, under StrictMode', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect(page.locator('.vadli-heading')).toHaveText('Vadli - Hello World')
  await expect(page.locator('.vadli-count')).toHaveText('203 photos') // every entry in photo-album.json
  expect(await tiles(page).first().locator('img').getAttribute('src')).toContain('fiddle-0027-ImageCloud/resources/images/album/')
  // StrictMode mounts, unmounts and mounts again: still one control, one set of header icons, one menu
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1)
  await expect(page.locator('.vadli-menu')).toHaveCount(1)
  await expect.poll(() => created(page)).toBe(1)
  await picturesLoaded(page)
  await page.waitForTimeout(400)
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

test('live options update the running control without restarting it', async ({ page }) => {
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

test('a structural option starts the control over', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect.poll(() => created(page)).toBe(1)
  const before = await tiles(page).count()
  await page.getByTestId('tiles-select').selectOption('24')
  await expect.poll(() => created(page)).toBe(2)
  await expect.poll(() => tiles(page).count()).toBeLessThanOrEqual(24)
  expect(await tiles(page).count()).toBeLessThan(before)
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1) // the old one was cleaned up
})

test('events come back through the callbacks, and the ref drives the control', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await page.getByTestId('pick3').click()
  await expect(page.getByTestId('picks')).toHaveText('3')
  await expect(page.locator('.vadli-tb-picks')).toBeVisible() // the header heart appears with the picks
  await page.getByTestId('open-first').click()
  await expect(page.getByTestId('log')).toContainText('opened _24_00045.jpg') // the first photo's name, from the feed
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('log')).toContainText('closed')
  await page.getByRole('button', { name: 'Clear picks' }).click()
  await expect(page.getByTestId('picks')).toHaveText('0')
})
