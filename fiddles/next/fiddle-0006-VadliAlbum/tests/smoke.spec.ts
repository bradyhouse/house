import { test, expect, type Page } from '@playwright/test'

const tiles = (page: Page) => page.locator('.vadli-tile')

// The photos are real pictures fetched over the network (the ImageCloud fiddle's photo-album.json): wait for them to arrive.
const picturesLoaded = (page: Page) =>
  expect
    .poll(() => page.locator('.vadli-tile img').evaluateAll((els) => els.length > 0 && (els as HTMLImageElement[]).every((i) => i.complete && i.naturalWidth > 0)), { timeout: 25_000 })
    .toBe(true)

test('the server fetches the feed and sends an empty box; the control starts in the browser', async ({ page, request }) => {
  // What the server (here: the dev server) sent, before any JavaScript ran
  const html = await (await request.get('/')).text()
  expect(html).toContain('data-testid="stage"')
  expect(html).toContain('Vadli in Next.js') // the Server Component's part of the page is there...
  expect(html).toMatch(/data-testid="fetched"[^>]*>203</) // ...including the count of photos IT fetched from the JSON feed...
  expect(html).not.toContain('vadli-tile') // ...but Vadli has built nothing yet: it needs the browser
  expect(html).not.toContain('vadli-toolbar')

  // After hydration the control is running, on the photos the server fetched
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect(page.locator('.vadli-heading')).toHaveText('Vadli - Hello World')
  await expect(page.locator('.vadli-count')).toHaveText('203 photos')
  expect(await tiles(page).first().locator('img').getAttribute('src')).toContain('fiddle-0027-ImageCloud/resources/images/album/')
  await expect(page.getByTestId('built-at')).toContainText('UTC')
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1) // dev mode runs StrictMode: still one set of header icons
  await expect(page.getByTestId('log')).toContainText('ready: 203 photos')
  await picturesLoaded(page)
  await page.waitForTimeout(400)
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

test('a live option updates the running control; the stylesheet from the layout is applied', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await page.getByTestId('title-input').fill('Our album')
  await expect(page.locator('.vadli-heading')).toHaveText('Our album')
  // the layout's `import '@hetalhouse/vadli/style'` took effect: the control's own stylesheet is what positions the tiles
  expect(await tiles(page).first().evaluate((e) => getComputedStyle(e).position)).toBe('absolute')
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1)
})

test('a structural option (the photos it is given) starts the control over', async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('.vadli-count')).toHaveText('203 photos')
  await page.getByTestId('count-select').selectOption('24')
  await expect(page.locator('.vadli-count')).toHaveText('24 photos')
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1) // the old control was cleaned up
})

test('events come back through the callbacks, and the ref drives the control', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await page.getByTestId('pick3').click()
  await expect(page.getByTestId('picks')).toHaveText('3')
  await expect(page.locator('.vadli-tb-picks')).toBeVisible()
  await page.getByTestId('open-first').click()
  await expect(page.getByTestId('log')).toContainText('opened _24_00045.jpg') // the first photo's name, from the feed
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('log')).toContainText('closed')
  await page.getByRole('button', { name: 'Clear picks' }).click()
  await expect(page.getByTestId('picks')).toHaveText('0')
})
