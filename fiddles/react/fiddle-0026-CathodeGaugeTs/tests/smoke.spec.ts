import { test, expect, type Page } from '@playwright/test'

const pixels = (page: Page) =>
  page.evaluate(() => document.querySelector<HTMLCanvasElement>('[data-testid=gauge]')!.toDataURL())

const setValue = (page: Page, v: number) =>
  page.locator('input[type=range]').evaluate((el, n) => {
    const input = el as HTMLInputElement
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    set.call(input, String(n)) // React tracks value; use the native setter so onChange fires
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, v)

// Count requestAnimationFrame calls so we can prove the loop STOPS when the needle arrives.
const countRaf = (page: Page) =>
  page.addInitScript(() => {
    const w = window as unknown as { __raf: number }
    w.__raf = 0
    const raf = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = (cb) => {
      w.__raf++
      return raf(cb)
    }
  })
const rafCount = (page: Page) => page.evaluate(() => (window as unknown as { __raf: number }).__raf)

test('fiddle loads and renders', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('gauge')).toBeVisible()
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

// ── "done" definition for the exercise ─────────────────────────────────────────

test('step 1: Cathode draws into the canvas', async ({ page }) => {
  await page.goto('/')
  const blank = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 360
    c.height = 160
    return c.toDataURL()
  })
  expect(await pixels(page)).not.toBe(blank)
})

test.describe('step 1b: crisp on retina', () => {
  test.use({ deviceScaleFactor: 2 })
  test('backing store is 2× the CSS size', async ({ page }) => {
    await page.goto('/')
    const s = await page.getByTestId('gauge').evaluate((c: HTMLCanvasElement) => ({ px: c.width, css: c.clientWidth }))
    expect(s.css).toBe(360)
    expect(s.px).toBe(720)
  })
})

test('step 2: the picture follows the value (and a settled redraw is deterministic)', async ({ page }) => {
  await page.goto('/')
  await setValue(page, -60)
  await page.waitForTimeout(1500) // let any animation settle
  const left = await pixels(page)
  await setValue(page, 60)
  await page.waitForTimeout(1500)
  const right = await pixels(page)
  expect(right).not.toBe(left)
  await setValue(page, -60)
  await page.waitForTimeout(1500)
  expect(await pixels(page)).toBe(left) // arrives exactly at the target, nothing smeared
})

test('step 3: the needle glides — a mid-flight frame differs from both ends', async ({ page }) => {
  await page.goto('/')
  await setValue(page, -80)
  await page.waitForTimeout(1500)
  const start = await pixels(page)
  await setValue(page, 80)
  await page.waitForTimeout(80) // early in the glide
  const mid = await pixels(page)
  await page.waitForTimeout(1500)
  const end = await pixels(page)
  expect(mid).not.toBe(start)
  expect(mid).not.toBe(end)
})

test('step 3b: the loop stops once the needle arrives (no forever-running rAF)', async ({ page }) => {
  await countRaf(page)
  await page.goto('/')
  await setValue(page, 50)
  await page.waitForTimeout(1500)
  const a = await rafCount(page)
  await page.waitForTimeout(600)
  const b = await rafCount(page)
  expect(b - a).toBeLessThanOrEqual(1)
})

test('step 3c: a new target mid-glide takes over cleanly (cleanup cancels the old loop)', async ({ page }) => {
  await page.goto('/')
  await setValue(page, 90)
  await page.waitForTimeout(60)
  await setValue(page, -40) // interrupt
  await page.waitForTimeout(1500)
  const interrupted = await pixels(page)
  await page.goto('/')
  await setValue(page, -40)
  await page.waitForTimeout(1500)
  expect(interrupted).toBe(await pixels(page)) // same end state as going there directly
})
