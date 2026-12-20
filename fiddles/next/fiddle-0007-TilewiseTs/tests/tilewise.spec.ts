import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

// The 3D scene exposes a test hook, window.__tilewise (stage, deck, session, drop, rules). A fixed puzzle (?seed), no news (?news=0), flat panel (?curv=0),
// no sway (?float=0) and a practice clock (?tick=0) keep it deterministic.
const FIXED = '/?seed=demo&news=0&curv=0&float=0&tick=0'
async function open(page: Page, qs = FIXED) {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()) })
  await page.goto(qs)
  await page.waitForFunction(() => !!(window as any).__tilewise)
  await page.waitForTimeout(800)
  return errors
}
const state = (page: Page) => page.evaluate(() => {
  const t = (window as any).__tilewise, g = t.session.game
  return { page: t.deck.page, cta: t.deck.cta, popup: t.deck.popup, plays: g.guesses.length, cur: g.cur.length, score: g.score, over: g.over, row: t.drop.row, round: t.session.round }
})

test('one 3D stage (a single canvas, no DOM controls), opening on the Rules with a START button', async ({ page }) => {
  const errors = await open(page)
  await expect(page.locator('canvas')).toHaveCount(1)
  expect(await page.locator('.tw-stage button, .tw-stage input, .tw-stage select').count()).toBe(0)           // the whole UI is painted on the canvas
  expect(await state(page)).toMatchObject({ page: 4, cta: 'start' })
  expect(errors).toEqual([])
  await page.screenshot({ path: 'tests/screenshot.png' })
})

test('START → the story → PLAY → the well, with Enter (and the maximize / reset-view controls work)', async ({ page }) => {
  const errors = await open(page)
  await page.keyboard.press('Enter')                                            // START
  expect(await state(page)).toMatchObject({ page: 3, cta: 'play' })              // the News page: the story the word came from
  await page.keyboard.press('Enter')                                            // PLAY
  expect(await state(page)).toMatchObject({ page: 0, cta: null })
  await page.evaluate(() => (window as any).__tilewise.toggleMax())
  await expect.poll(() => page.evaluate(() => (window as any).__tilewise.maxed)).toBe(true)
  await page.keyboard.press('Escape')                                           // Esc restores the view
  await expect.poll(() => page.evaluate(() => (window as any).__tilewise.maxed)).toBe(false)
  expect(errors).toEqual([])
})

test('plays a word: tiles fill the row, PLAY stacks it with colours and a score', async ({ page }) => {
  const errors = await open(page, FIXED + '&skip=1')
  await page.evaluate(() => { const s = (window as any).__tilewise.session; s.game.rack.slice(0, 5).forEach((t: any) => s.act({ type: 'tile', id: t.id })) })
  expect((await state(page)).cur).toBe(5)
  await page.keyboard.press('Enter')
  if ((await state(page)).plays === 0) await page.keyboard.press('Enter')       // not a word: the first PLAY only warns, the second plays it as a 0-point probe
  const s = await state(page)
  expect(s.plays).toBe(1); expect(s.cur).toBe(0)
  expect(errors).toEqual([])
})

test('the keyboard types and Backspace undoes (on the well)', async ({ page }) => {
  await open(page, FIXED + '&skip=1')
  const letters = await page.evaluate(() => (window as any).__tilewise.session.game.rack.slice(0, 3).map((t: any) => t.ch))
  for (const ch of letters) await page.keyboard.press(ch)
  expect((await state(page)).cur).toBe(3)
  await page.keyboard.press('Backspace')
  expect((await state(page)).cur).toBe(2)
})

test('Drop: the row falls down the well on its own', async ({ page }) => {
  await open(page, '/?seed=demo&news=0&curv=0&float=0&tick=1200&skip=1')         // 1.2 s per row is the fastest tick
  const r0 = (await state(page)).row                                             // however long the page took to load, it must keep falling from here
  await expect.poll(async () => (await state(page)).row, { timeout: 6000 }).toBeGreaterThan(r0)
})

test('the news: with the feeds mocked, the round starts from a real sentence that contains the word', async ({ page }) => {
  await page.route('**/*wikipedia.org/**', (route) => {
    if (route.request().url().includes('/rest_v1/feed/featured/')) return route.fulfill({ contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ news: [{ story: 'Scientists announce a major breakthrough after the first storm hit the coast.', links: [] }] }) })
    return route.fulfill({ status: 404, headers: { 'access-control-allow-origin': '*' }, body: '' })
  })
  await open(page, '/?news=1&seed=news&curv=0&float=0&tick=0&skip=1')
  await expect.poll(() => page.evaluate(() => !!(window as any).__tilewise.session.storyInfo), { timeout: 10000 }).toBe(true)
  const info = await page.evaluate(() => (window as any).__tilewise.session.storyInfo)
  expect(info.sentence.toLowerCase()).toContain(info.word)
  expect(await page.evaluate(() => (window as any).__tilewise.session.game.secret)).toBe(info.word)
})
