import { test, expect } from '@playwright/test'

// Fixed puzzle (?seed), no news (?news=0), practice clock (?tick=0): the row only moves when the player does.
const PRACTICE = '/?news=0&seed=demo&tick=0'

test('plays a word: tiles fill the falling row, PLAY stacks it with colours and a score', async ({ page }) => {
  await page.goto(PRACTICE)
  await expect(page.locator('.tw-story')).toBeVisible()
  await expect(page.locator('.tw-tile').first()).toBeDisabled()           // the story is showing: nothing can be typed until PLAY
  await page.locator('.tw-go').click()                                    // PLAY on the story card
  const tiles = page.locator('.tw-tile')
  for (let i = 0; i < 5; i++) await tiles.nth(i).click()
  await expect(page.locator('.tw-row.falling .tw-cell.typed')).toHaveCount(5)
  await page.locator('.tw-btn.play').click()
  if (await page.locator('.tw-row.stack').count() === 0) {                // not a real word: the first PLAY only warns, the second plays it as a 0-point probe
    await expect(page.locator('.tw-msg')).toContainText("isn't a word")
    await page.locator('.tw-btn.play').click()
  }
  await expect(page.locator('.tw-row.stack')).toHaveCount(1)
  expect(await page.locator('.tw-row.stack .tw-cell.hit, .tw-row.stack .tw-cell.near, .tw-row.stack .tw-cell.miss').count()).toBe(5)
  await expect(page.locator('.tw-row.falling .tw-cell.typed')).toHaveCount(0)
  await expect(page.locator('.tw-stats')).toContainText('plays left')
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })     // fiddle publish reuses this shot as the gallery thumbnail
})

test('the keyboard types, Backspace undoes', async ({ page }) => {
  await page.goto(PRACTICE)
  await page.locator('.tw-go').click()
  const letters = await page.locator('.tw-tile').allTextContents()
  for (const ch of letters.slice(0, 3)) await page.keyboard.press(ch)
  await expect(page.locator('.tw-row.falling .tw-cell.typed')).toHaveCount(3)
  await page.keyboard.press('Backspace')
  await expect(page.locator('.tw-row.falling .tw-cell.typed')).toHaveCount(2)
})

test('Drop: the row falls down the well on its own (and not before PLAY)', async ({ page }) => {
  await page.goto('/?news=0&seed=demo&tick=1200')                          // 1.2 s per row is the fastest tick
  const rowIndex = () => page.locator('.tw-row').evaluateAll((rows) => rows.findIndex((r) => r.classList.contains('falling')))
  expect(await rowIndex()).toBe(0)
  await page.waitForTimeout(1600)
  expect(await rowIndex(), 'it must not fall while the story is showing').toBe(0)
  await page.locator('.tw-go').click()
  await expect.poll(rowIndex, { timeout: 5000 }).toBeGreaterThan(0)
})

test('the news: with the live feeds mocked, the story shows a sentence with the word blanked', async ({ page }) => {
  await page.route('**/*wikipedia.org/**', (route) => {
    const u = route.request().url()
    if (u.includes('/rest_v1/feed/featured/')) return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ news: [{ story: 'Scientists announce a major breakthrough after the first storm hit the coast.', links: [] }] }) })
    return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
  })
  await page.goto('/?news=1&seed=news')
  await expect(page.locator('.tw-story p')).toContainText('_____', { timeout: 10000 })
})
