import { test, expect } from '@playwright/test'

const tiles = (page: import('@playwright/test').Page) => page.locator('.vadli-tile')

test('the server sends an empty box; the control starts in the browser', async ({ page, request }) => {
  // What the server (here: the static export / dev server) sent, before any JavaScript ran
  const html = await (await request.get('/')).text()
  expect(html).toContain('data-testid="stage"')
  expect(html).toContain('Vadli in Next.js') // the Server Component's part of the page is there...
  expect(html).not.toContain('vadli-tile') // ...but Vadli has built nothing yet: it needs the browser
  expect(html).not.toContain('vadli-toolbar')

  // After hydration the control is running
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await expect(page.locator('.vadli-heading')).toHaveText("Hetal & Brady's Wedding")
  await expect(page.locator('.vadli-count')).toHaveText('36 photos')
  await expect(page.getByTestId('built-at')).toContainText('UTC') // data prepared on the server reached the client component
  await expect(page.locator('.vadli-toolbar')).toHaveCount(1) // dev mode runs StrictMode: still one set of header icons
  await expect(page.getByTestId('log')).toContainText('ready: 36 photos')
  await page.waitForTimeout(600) // let the first frame settle for a stable thumbnail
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

test('events come back through the callbacks, and the ref drives the control', async ({ page }) => {
  await page.goto('/')
  await expect(tiles(page).first()).toBeVisible()
  await page.getByTestId('pick3').click()
  await expect(page.getByTestId('picks')).toHaveText('3')
  await expect(page.locator('.vadli-tb-picks')).toBeVisible()
  await page.getByTestId('open-first').click()
  await expect(page.getByTestId('log')).toContainText('opened Sample 1')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('log')).toContainText('closed')
  await page.getByRole('button', { name: 'Clear picks' }).click()
  await expect(page.getByTestId('picks')).toHaveText('0')
})
