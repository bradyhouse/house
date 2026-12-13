import { test, expect, type Page } from '@playwright/test'

const GAUGES = ['gauge-hero', 'gauge-crypto', 'gauge-equities', 'gauge-futures']

const pixels = (page: Page, id = 'gauge-hero') =>
  page.evaluate((tid) => document.querySelector<HTMLCanvasElement>(`[data-testid=${tid}]`)!.toDataURL(), id)

// Count requestAnimationFrame calls so we can prove the glide loop STOPS when the needle arrives.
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

const tickOf = async (page: Page) => Number(/tick (\d+)/.exec((await page.getByTestId('tick').textContent()) ?? '')?.[1])

test('fiddle loads and renders four gauges', async ({ page }) => {
  await page.goto('/')
  for (const id of GAUGES) await expect(page.getByTestId(id)).toBeVisible()
  await page.waitForTimeout(600) // let the first frame settle for a stable thumbnail
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

test('every gauge actually draws (Cathode painted pixels, not a blank canvas)', async ({ page }) => {
  await page.goto('/')
  for (const id of GAUGES) {
    const blank = await page.evaluate((tid) => {
      const c = document.querySelector<HTMLCanvasElement>(`[data-testid=${tid}]`)!
      const b = document.createElement('canvas')
      b.width = c.width
      b.height = c.height
      return b.toDataURL()
    }, id)
    expect(await pixels(page, id), id).not.toBe(blank)
  }
})

test.describe('crisp on retina', () => {
  test.use({ deviceScaleFactor: 2 })
  test('backing store is 2× the CSS size, in both dimensions', async ({ page }) => {
    await page.goto('/')
    const s = await page.getByTestId('gauge-hero').evaluate((c: HTMLCanvasElement) => ({
      w: c.width,
      h: c.height,
      cssW: c.clientWidth,
      cssH: c.clientHeight
    }))
    expect(s.w).toBe(s.cssW * 2)
    expect(s.h).toBe(s.cssH * 2)
  })
})

test('the feed is live: ticks advance and the gauges follow', async ({ page }) => {
  await page.goto('/')
  const t0 = await tickOf(page)
  const before = await pixels(page)
  await page.waitForTimeout(2600)
  expect(await tickOf(page)).toBeGreaterThan(t0)
  expect(await pixels(page)).not.toBe(before)
})

test('pause freezes the feed, resume restarts it', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Pause/ }).click()
  await expect(page.getByTestId('tick')).toContainText('paused')
  const t = await tickOf(page)
  await page.waitForTimeout(2600)
  expect(await tickOf(page)).toBe(t)
  await page.getByRole('button', { name: /Resume/ }).click()
  await expect.poll(() => tickOf(page), { timeout: 5000 }).toBeGreaterThan(t)
})

test('themes re-skin the page and the canvas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Pause/ }).click() // freeze so only the theme changes pixels
  const main = page.locator('main.app')
  const phosphor = await pixels(page)
  await page.getByRole('button', { name: 'Amber' }).click()
  await expect(main).toHaveAttribute('data-theme', 'amber')
  const amber = await pixels(page)
  await page.getByRole('button', { name: 'Paper' }).click()
  await expect(main).toHaveAttribute('data-theme', 'paper')
  const paper = await pixels(page)
  expect(new Set([phosphor, amber, paper]).size).toBe(3)
})

test.describe('the glide', () => {
  test('a shock moves the needle, then the animation loop STOPS (no runaway rAF)', async ({ page }) => {
    await countRaf(page)
    await page.goto('/')
    await page.getByRole('button', { name: /Pause/ }).click() // no feed ticks to muddy the count
    const rest = await pixels(page)
    await page.getByRole('button', { name: '+80' }).click()
    await page.waitForTimeout(150)
    expect(await pixels(page)).not.toBe(rest) // moving
    await page.waitForTimeout(2500) // settle
    const n = await rafCount(page)
    await page.waitForTimeout(1000)
    expect(await rafCount(page)).toBe(n) // not one more frame requested once arrived
    await expect(page.getByTestId('gauge-hero')).toHaveAttribute('aria-label', /\+80, net long/)
  })

  test('interrupting a glide mid-flight leaves exactly one loop (cleanup works)', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: /Pause/ }).click()
    await page.getByRole('button', { name: '-80' }).click()
    await page.waitForTimeout(250) // needle is mid-sweep…
    await page.getByRole('button', { name: '+80' }).click() // …change the target
    await page.waitForTimeout(2800)
    // Without cleanup the abandoned −80 loop keeps tugging the needle back toward −80 while the
    // new loop pulls toward +80: the two never agree, so the needle stalls near the middle. With
    // cleanup it arrives at the target. (The ref is exposed as data-shown for exactly this check.)
    await expect(page.getByTestId('gauge-hero')).toHaveAttribute('aria-label', /\+80, net long/)
    for (const id of GAUGES) {
      const shown = Number(await page.getByTestId(id).getAttribute('data-shown'))
      expect(shown, `${id} needle should have arrived at +80`).toBeGreaterThan(79.5)
    }
  })
})

test('canvases are labelled for assistive tech and the label tracks the value', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: /Pause/ }).click()
  await page.getByRole('button', { name: '0', exact: true }).click()
  await expect(page.getByTestId('gauge-hero')).toHaveAttribute('aria-label', /Net book tilt: 0, flat/)
  await page.getByRole('button', { name: '-80' }).click()
  await expect(page.getByTestId('gauge-crypto')).toHaveAttribute('aria-label', /Crypto tilt: -80, net short/)
})

test('no errors or warnings, even under StrictMode double-mounting', async ({ page }) => {
  const problems: string[] = []
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`))
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`${m.type()}: ${m.text()}`)
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Amber' }).click()
  await page.getByRole('button', { name: '+80' }).click()
  await page.getByRole('button', { name: /Pause/ }).click()
  await page.waitForTimeout(1500)
  expect(problems).toEqual([])
})
