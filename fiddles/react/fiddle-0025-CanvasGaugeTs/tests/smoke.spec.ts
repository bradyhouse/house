import { test, expect, type Page } from '@playwright/test'

// Hash of the canvas pixels — if the picture changes, so does this.
const pixels = (page: Page) =>
  page.evaluate(() => {
    const c = document.querySelector<HTMLCanvasElement>('[data-testid=gauge]')!
    return c.toDataURL()
  })

const setValue = (page: Page, v: number) =>
  page.locator('input[type=range]').evaluate((el, n) => {
    const input = el as HTMLInputElement
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
    set.call(input, String(n)) // React tracks value; use the native setter so onChange fires
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }, v)

test('fiddle loads and renders', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('gauge')).toBeVisible()
  // fiddle publish reuses this shot for the portfolio thumbnail
  await page.screenshot({ path: 'tests/screenshot.png', fullPage: true })
})

// ── "done" definition for the exercise ─────────────────────────────────────────

test('step 1: the gauge draws something', async ({ page }) => {
  await page.goto('/')
  const blank = await page.evaluate(() => {
    const c = document.createElement('canvas')
    c.width = 240
    c.height = 240
    return c.toDataURL()
  })
  expect(await pixels(page)).not.toBe(blank)
})

test('step 2: the picture follows the value prop', async ({ page }) => {
  await page.goto('/')
  await setValue(page, 10)
  const low = await pixels(page)
  await setValue(page, 90)
  const high = await pixels(page)
  expect(high).not.toBe(low)
  await setValue(page, 10)
  expect(await pixels(page)).toBe(low) // redraw CLEARS the old frame (no smear)
})

test('given: the accessible label tracks the value (already wired for you)', async ({ page }) => {
  await page.goto('/')
  await setValue(page, 73)
  await expect(page.getByTestId('gauge')).toHaveAttribute('aria-label', 'gauge value 73')
})

test.describe('step 3: crisp on retina', () => {
  test.use({ deviceScaleFactor: 2 })
  test('backing store is 2× the CSS size', async ({ page }) => {
    await page.goto('/')
    const size = await page.getByTestId('gauge').evaluate((c: HTMLCanvasElement) => ({
      px: c.width,
      css: c.clientWidth
    }))
    expect(size.css).toBe(240)
    expect(size.px).toBe(480)
  })
})
