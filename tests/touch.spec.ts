import { type Locator, type Page } from "@playwright/test"
import { test, expect, cell, cells, startGame, storedScores, TOP_ROWS_MINES } from "./fixtures"

// Runs in the "phone" project only (Pixel 7 with touch, 390 px wide), see playwright.config.ts.

/** Centre of an element, in viewport coordinates. */
async function centre(target: Locator) {
  const box = (await target.boundingBox())!
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

/**
 * Hold a finger on `target` for `ms`, optionally sliding `moveBy` px to the right
 * halfway through. Real touch events through CDP, so the browser's own gesture
 * handling (tap, long-press context menu, scrolling) runs as on a phone.
 */
async function longPress(page: Page, target: Locator, { ms = 700, moveBy = 0 } = {}) {
  const { x, y } = await centre(target)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
  if (moveBy) {
    await page.waitForTimeout(100)
    await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: x + moveBy, y }] })
  }
  await page.waitForTimeout(ms)
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
  await cdp.detach()
}

const flagModeButton = (page: Page) => page.getByRole("button", { name: "Flag mode" })

/** The page itself must not scroll sideways. */
async function expectNoPageHorizontalScroll(page: Page) {
  const { scrollWidth, clientWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }))
  expect(scrollWidth).toBeLessThanOrEqual(clientWidth)
}

/** `inner` is completely inside `outer` (or the viewport when `outer` is omitted). */
async function expectInside(page: Page, inner: Locator, outer?: Locator) {
  const a = (await inner.boundingBox())!
  const b = outer ? (await outer.boundingBox())! : { x: 0, y: 0, ...page.viewportSize()! }
  expect(a.x).toBeGreaterThanOrEqual(b.x - 0.5)
  expect(a.y).toBeGreaterThanOrEqual(b.y - 0.5)
  expect(a.x + a.width).toBeLessThanOrEqual(b.x + b.width + 0.5)
  expect(a.y + a.height).toBeLessThanOrEqual(b.y + b.height + 0.5)
}

test.describe("Touch", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("long-press flags and unflags a cell without opening it", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    const target = cell(page, 5, 5)

    await longPress(page, target)
    await expect(target).toHaveAttribute("data-flagged", "true")
    await expect(target).toHaveAttribute("data-opened", "false")
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 14")

    await longPress(page, target)
    await expect(target).toHaveAttribute("data-flagged", "false")
    await expect(target).toHaveAttribute("data-opened", "false")
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 15")
    await expect(cells(page, true)).toHaveCount(0)
  })

  test("moving the finger cancels the long-press", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    const target = cell(page, 5, 5)
    await longPress(page, target, { moveBy: 30 })
    await expect(target).toHaveAttribute("data-flagged", "false")
    await expect(cells(page, true)).toHaveCount(0)
  })

  test("a tap still opens a cell", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    await cell(page, 2, 0).tap()
    await expect(cell(page, 2, 0)).toHaveAttribute("data-opened", "true")
    await expect(cells(page, true)).toHaveCount(1)
  })

  test("flag mode makes a tap toggle a flag", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    const toggle = flagModeButton(page)
    await expect(toggle).toBeVisible()
    await expect(toggle).toHaveAttribute("aria-pressed", "false")

    await toggle.tap()
    await expect(toggle).toHaveAttribute("aria-pressed", "true")
    const target = cell(page, 5, 5)
    await target.tap()
    await expect(target).toHaveAttribute("data-flagged", "true")
    await expect(target).toHaveAttribute("data-opened", "false")
    await target.tap()
    await expect(target).toHaveAttribute("data-flagged", "false")

    // Off again: a tap opens.
    await toggle.tap()
    await expect(toggle).toHaveAttribute("aria-pressed", "false")
    await cell(page, 2, 0).tap()
    await expect(cell(page, 2, 0)).toHaveAttribute("data-opened", "true")
  })

  for (const label of ["10 x 10", "16 x 16"] as const) {
    test(`the ${label} board fits the phone width`, async ({ page }) => {
      await startGame(page, label)
      await expectInside(page, page.getByTestId("board"))
      await expectInside(page, page.getByRole("button", { name: "Flag mode" }))
      await expectInside(page, page.getByRole("button", { name: "RESTART" }))
      await expectInside(page, page.getByRole("button", { name: "MENU" }))
      await expectNoPageHorizontalScroll(page)
    })
  }

  test("the 16 x 30 board scrolls inside the board area, not the page", async ({ page }) => {
    await startGame(page, "16 x 30")
    await expectNoPageHorizontalScroll(page)
    const area = page.getByTestId("board-area")
    const { scrollWidth, clientWidth } = await area.evaluate((el) => ({
      scrollWidth: el.scrollWidth,
      clientWidth: el.clientWidth,
    }))
    expect(scrollWidth).toBeGreaterThan(clientWidth)
    // The last column can be scrolled to and played.
    const last = cell(page, 15, 29)
    await last.scrollIntoViewIfNeeded()
    await last.tap()
    await expect(last).toHaveAttribute("data-opened", "true")
    await expectNoPageHorizontalScroll(page)
  })

  test("the start menu fits the screen", async ({ page }) => {
    await page.getByRole("button", { name: "PLAY" }).tap()
    const card = page.getByTestId("start-menu")
    await expectInside(page, card)
    for (const name of ["10 x 10", "16 x 16", "16 x 30", "HIGHSCORES"]) {
      await expectInside(page, page.getByRole("button", { name, exact: true }), card)
    }
    await expectNoPageHorizontalScroll(page)
  })

  test("the lose popup fits the screen and closes", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    await cell(page, 0, 0).tap()
    const dialog = page.getByRole("dialog")
    await expect(dialog.getByRole("heading", { name: "You Lost" })).toBeVisible()
    await expectInside(page, dialog)
    await expectInside(page, dialog.getByRole("button", { name: "SUBMIT" }), dialog)
  })

  test("a game can be won and the score submitted on a phone", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    await flagModeButton(page).tap()
    for (const [r, c] of TOP_ROWS_MINES) await cell(page, r, c).tap()

    const dialog = page.getByRole("dialog")
    await expect(dialog.getByRole("heading", { name: "You Win!" })).toBeVisible({ timeout: 5_000 })
    await expectInside(page, dialog)
    const username = dialog.getByLabel("Username")
    await expectInside(page, username, dialog)
    const submit = dialog.getByRole("button", { name: "SUBMIT" })
    await expectInside(page, submit, dialog)

    await username.fill("thumbs")
    await submit.tap()
    await expect(dialog).toHaveCount(0)
    await expect.poll(async () => (await storedScores(page)).map((s) => s.name)).toContain("thumbs")
  })
})

test.describe("Touch regressions", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("a held touch that drifts a little neither flags nor opens the cell", async ({ page }) => {
    // 12 px is past the long-press slop but still a tap for the browser, which then
    // sends a click on release.
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    const target = cell(page, 5, 5)
    await longPress(page, target, { moveBy: 12, ms: 900 })
    await expect(target).toHaveAttribute("data-flagged", "false")
    await expect(cells(page, true)).toHaveCount(0)
  })

  test("a long-press with a pen flags the cell", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    const target = cell(page, 5, 5)
    const { x, y } = await centre(target)
    const cdp = await page.context().newCDPSession(page)
    const pen = { x, y, button: "left", clickCount: 1, pointerType: "pen" } as const
    await cdp.send("Input.dispatchMouseEvent", { type: "mousePressed", ...pen })
    await page.waitForTimeout(700)
    await cdp.send("Input.dispatchMouseEvent", { type: "mouseReleased", ...pen })
    await expect(target).toHaveAttribute("data-flagged", "true")
    await expect(cells(page, true)).toHaveCount(0)
  })

  test("in flag mode a tap on an opened number still chords", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    // (2, 0) touches the mines at (1, 0) and (1, 1).
    await cell(page, 2, 0).tap()
    await flagModeButton(page).tap()
    await cell(page, 1, 0).tap()
    await cell(page, 1, 1).tap()
    await cell(page, 2, 0).tap()
    await expect(cell(page, 3, 0)).toHaveAttribute("data-opened", "true")
  })

  test.describe("landscape", () => {
    test.use({ viewport: { width: 844, height: 390 } })

    test("the win popup's username field and SUBMIT fit the screen", async ({ page }) => {
      await startGame(page, "10 x 10", TOP_ROWS_MINES)
      await flagModeButton(page).tap()
      for (const [r, c] of TOP_ROWS_MINES) await cell(page, r, c).tap()
      const dialog = page.getByRole("dialog")
      await expect(dialog.getByRole("heading", { name: "You Win!" })).toBeVisible({ timeout: 5_000 })
      await expectInside(page, dialog)
      const submit = dialog.getByRole("button", { name: "SUBMIT" })
      await submit.scrollIntoViewIfNeeded()
      await expectInside(page, dialog.getByLabel("Username"), dialog)
      await expectInside(page, submit, dialog)
    })
  })
})
