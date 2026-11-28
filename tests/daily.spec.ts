import { test, expect, cell, cells, openMenu, storedScores, type BoardLabel } from "./fixtures"
import type { Page } from "@playwright/test"

// The hub's daily challenge: with ctx.daily ({ date, seed }) the mines come from a PRNG
// seeded with it (and the board size), so everyone gets the same boards that day. The
// standalone page takes a daily from window.__gameHubDaily, which is how these tests inject one.

type Daily = { date: string; seed: number }
const DAILY: Daily = { date: "2026-11-28", seed: 20261128 }
const OTHER_DAY: Daily = { date: "2026-11-29", seed: 20261129 }

async function openDaily(page: Page, daily: Daily) {
  await page.addInitScript((daily) => {
    ;(window as unknown as { __gameHubDaily: Daily }).__gameHubDaily = daily
  }, daily)
  await page.goto("/")
}

async function startBoard(page: Page, label: BoardLabel) {
  await openMenu(page, "PLAY")
  await page.getByRole("button", { name: label }).click()
  await expect(cells(page).first()).toBeVisible()
}

/** Opens hidden cells until a mine goes off; the lost game shows every cell. Returns the mine positions. */
async function loseAndReadMines(page: Page): Promise<string[]> {
  await page.evaluate(async () => {
    for (let i = 0; i < 1000 && !document.querySelector('[aria-label*=", mine"]'); i++) {
      const hidden = document.querySelector<HTMLElement>('[data-testid^="cell-"][data-opened="false"]')
      if (!hidden) break
      hidden.click()
      await new Promise((r) => requestAnimationFrame(r))
    }
  })
  await expect(page.getByRole("dialog").getByRole("heading", { name: "You Lost" })).toBeVisible()
  return page
    .locator('[data-testid^="cell-"]')
    .evaluateAll((els) =>
      els.filter((el) => el.getAttribute("aria-label")!.endsWith(", mine")).map((el) => el.dataset.testid!),
    )
}

test("the same daily places the same mines on every load", async ({ browser }) => {
  test.slow() // two games, each opened until a mine goes off
  const layouts = []
  for (let i = 0; i < 2; i++) {
    const page = await browser.newPage()
    await openDaily(page, DAILY)
    await startBoard(page, "10 x 10")
    layouts.push(await loseAndReadMines(page))
    await page.close()
  }
  expect(layouts[0]).toHaveLength(15)
  expect(layouts[0]).toEqual(layouts[1])
})

test("another day places other mines", async ({ page }) => {
  test.slow() // two games, each opened until a mine goes off
  await openDaily(page, DAILY)
  await startBoard(page, "10 x 10")
  const today = await loseAndReadMines(page)
  const other = await page.context().newPage()
  await openDaily(other, OTHER_DAY)
  await startBoard(other, "10 x 10")
  expect(await loseAndReadMines(other)).not.toEqual(today)
})

test("a daily shows a badge with its date; a normal game does not", async ({ page }) => {
  await openDaily(page, DAILY)
  await expect(page.getByTestId("daily-badge")).toHaveText("Daily 2026-11-28")
  await startBoard(page, "10 x 10")
  await expect(page.getByTestId("daily-badge")).toHaveText("Daily 2026-11-28")
  const normal = await page.context().newPage()
  await normal.goto("/")
  await expect(normal.getByRole("heading", { name: "Minesweeper" })).toBeVisible()
  await expect(normal.getByTestId("daily-badge")).toHaveCount(0)
})

test("a daily win is saved with the daily variant and listed apart from the normal scores", async ({ page }) => {
  test.slow() // one game lost to see the mines, then won
  await openDaily(page, DAILY)
  await startBoard(page, "10 x 10")
  const mines = await loseAndReadMines(page)
  await page.keyboard.press("Escape")
  await page.getByRole("button", { name: "RESTART" }).click()
  await expect(cells(page, true)).toHaveCount(0)
  // RESTART in a daily deals the same board again.
  for (const id of mines) {
    const [, r, c] = id.split("-").map(Number)
    await cell(page, r, c).click({ button: "right" })
  }
  await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 0")
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("heading", { name: "You Win!" })).toBeVisible({ timeout: 5_000 })
  await dialog.getByLabel("Username").fill("daily")
  await dialog.getByRole("button", { name: "SUBMIT" }).click()
  await expect(dialog).toHaveCount(0)
  expect((await storedScores(page)).filter((s) => s.name === "daily")).toEqual([
    expect.objectContaining({ variant: "daily-2026-11-28:3" }),
  ])

  // The daily list has only the daily score...
  await page.getByRole("button", { name: "MENU" }).click()
  await openMenu(page, "HIGHSCORES")
  await page.getByRole("button", { name: "10 x 10" }).click()
  await expect(page.getByTestId("highscore-row")).toHaveCount(1)
  await expect(page.getByTestId("highscore-row")).toContainText("daily")

  // ...and a normal game's list has only the normal ones (alice and bob from the fixture).
  const normal = await page.context().newPage()
  await normal.goto("/")
  await openMenu(normal, "HIGHSCORES")
  await normal.getByRole("button", { name: "10 x 10" }).click()
  await expect(normal.getByTestId("highscore-row")).toHaveCount(2)
  await expect(normal.getByTestId("highscore-row").filter({ hasText: "daily" })).toHaveCount(0)
})

test("a malformed ctx.daily is ignored", async ({ page }) => {
  await page.addInitScript(() => {
    ;(window as unknown as { __gameHubDaily: unknown }).__gameHubDaily = { date: 20261128 }
  })
  await page.goto("/")
  await expect(page.getByRole("heading", { name: "Minesweeper" })).toBeVisible()
  await expect(page.getByTestId("daily-badge")).toHaveCount(0)
})

const PHONE = { width: 390, height: 844 }
const BADGE_CASES = [
  { label: "10 x 10", viewport: undefined },
  { label: "16 x 30", viewport: undefined },
  { label: "10 x 10", viewport: PHONE },
  { label: "16 x 16", viewport: PHONE },
] as const

for (const { label, viewport } of BADGE_CASES) {
  test(`the daily badge covers no cell of a ${label} board${viewport ? " on a phone" : ""}`, async ({ page }) => {
    if (viewport) await page.setViewportSize(viewport)
    await openDaily(page, DAILY)
    await startBoard(page, label)
    const badge = (await page.getByTestId("daily-badge").boundingBox())!
    const overlapping = await cells(page).evaluateAll(
      (els, b) =>
        els.filter((el) => {
          const r = el.getBoundingClientRect()
          return r.left < b.x + b.width && b.x < r.right && r.top < b.y + b.height && b.y < r.bottom
        }).length,
      badge,
    )
    expect(overlapping).toBe(0)
  })
}

test("a ctx.daily with a date that is not YYYY-MM-DD is ignored", async ({ page }) => {
  await openDaily(page, { date: "", seed: 5 })
  await expect(page.getByRole("heading", { name: "Minesweeper" })).toBeVisible()
  await expect(page.getByTestId("daily-badge")).toHaveCount(0)
})
