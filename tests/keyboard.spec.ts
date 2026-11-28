import { type Page } from "@playwright/test"
import { test, expect, cell, placeMines, startGame, storedScores, TOP_ROWS_MINES } from "./fixtures"

const LENGTH_ERROR = "Length must be between 0 and 16"

/** The board cell that currently has keyboard focus, by its accessible name. */
const focusedCell = (page: Page, name: string) => expect(page.getByRole("gridcell", { name, exact: true })).toBeFocused()

/** Press `key` `times` times. */
async function press(page: Page, key: string, times = 1) {
  for (let n = 0; n < times; n++) await page.keyboard.press(key)
}

/** Tab forward until the button named `name` has focus. */
async function tabTo(page: Page, name: string) {
  const target = page.getByRole("button", { name, exact: true })
  for (let n = 0; n < 10; n++) {
    await page.keyboard.press("Tab")
    if (await target.evaluate((el) => el === document.activeElement).catch(() => false)) return
  }
  await expect(target).toBeFocused()
}

/** Open the start menu with the keyboard only and start a 10 x 10 game with TOP_ROWS_MINES. */
async function startKeyboardGame(page: Page) {
  await tabTo(page, "PLAY")
  await page.keyboard.press("Enter")
  await tabTo(page, "10 x 10")
  await placeMines(page, "10 x 10", TOP_ROWS_MINES)
  await page.keyboard.press("Enter")
  await expect(page.getByRole("grid", { name: "Minesweeper board" })).toBeVisible()
}

test.describe("Keyboard play", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("a whole game can be won with the keyboard only", async ({ page }) => {
    await startKeyboardGame(page)

    // The first cell has focus; arrows stop at the board edges.
    await focusedCell(page, "Row 1, column 1, hidden")
    await press(page, "ArrowUp")
    await press(page, "ArrowLeft")
    await focusedCell(page, "Row 1, column 1, hidden")

    // Open (2, 0), which touches two mines.
    await press(page, "ArrowDown", 2)
    await page.keyboard.press("Enter")
    await focusedCell(page, "Row 3, column 1, 2 mines nearby")

    // Flag the whole first row ...
    await press(page, "ArrowUp", 2)
    for (let c = 0; c < 10; c++) {
      if (c > 0) await press(page, "ArrowRight")
      await press(page, "f")
    }
    await focusedCell(page, "Row 1, column 10, flagged")
    // ... and the first half of the second row, right to left.
    await press(page, "ArrowDown")
    await press(page, "ArrowLeft", 5)
    for (let c = 4; c >= 0; c--) {
      if (c < 4) await press(page, "ArrowLeft")
      await press(page, "F")
    }
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 0")

    // The win popup focuses the username field and Enter submits it.
    const dialog = page.getByRole("dialog", { name: "You Win!" })
    await expect(dialog).toBeVisible({ timeout: 5_000 })
    await expect(dialog.getByLabel("Username")).toBeFocused()
    await page.keyboard.type("keys")
    await page.keyboard.press("Enter")

    await expect(dialog).toHaveCount(0)
    expect((await storedScores(page)).filter((s) => s.name === "keys")).toHaveLength(1)
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 15")
  })

  test("F toggles a flag and a flagged cell cannot be opened", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, "ArrowDown", 5)
    await press(page, "ArrowRight", 5)

    await press(page, "f")
    await focusedCell(page, "Row 6, column 6, flagged")
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 14")

    await press(page, "Enter")
    await press(page, " ")
    await expect(cell(page, 5, 5)).toHaveAttribute("data-opened", "false")

    await press(page, "f")
    await focusedCell(page, "Row 6, column 6, hidden")
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 15")
  })

  test("Space opens a cell and empty cells flood-fill", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, "ArrowDown", 9)
    await press(page, " ")
    await focusedCell(page, "Row 10, column 1, empty")
    await expect(page.getByRole("gridcell", { name: "Row 3, column 1, 2 mines nearby" })).toBeVisible()
    await expect(page.getByRole("gridcell", { name: "Row 3, column 6, 1 mine nearby" })).toBeVisible()
    // Space must not scroll the page.
    expect(await page.evaluate(() => window.scrollY)).toBe(0)
  })

  test("losing focuses the popup button and Escape returns focus to the board", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, "Enter")

    const dialog = page.getByRole("dialog", { name: "You Lost" })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole("button", { name: "SUBMIT" })).toBeFocused()

    await press(page, "Escape")
    await expect(dialog).toHaveCount(0)
    await focusedCell(page, "Row 1, column 1, mine")
    await expect(page.getByRole("gridcell", { name: /, mine$/ })).toHaveCount(15)
  })

  test("the focused cell has a visible focus indicator", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, "ArrowRight")
    const focused = page.getByRole("gridcell", { name: "Row 1, column 2, hidden" })
    await expect(focused).toBeFocused()
    expect(await focused.evaluate((el) => getComputedStyle(el).outlineStyle)).not.toBe("none")
  })

  test("the board has one tab stop that follows the active cell", async ({ page }) => {
    await startKeyboardGame(page)
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveCount(1)
    await press(page, "ArrowDown", 3)
    await expect(page.locator('[role="gridcell"][tabindex="0"]')).toHaveAccessibleName("Row 4, column 1, hidden")

    // Tabbing away and back lands on the same cell.
    await press(page, "Shift+Tab")
    await press(page, "Tab")
    await focusedCell(page, "Row 4, column 1, hidden")
  })

  test("highscores view is keyboard reachable and back returns focus to the menu", async ({ page }) => {
    await tabTo(page, "HIGHSCORES")
    await press(page, "Enter")
    await tabTo(page, "16 x 16")
    await press(page, "Enter")
    await expect(page.getByRole("heading", { name: "Highscores" })).toBeVisible()
    await expect(page.getByRole("button", { name: "back" })).toBeFocused()

    await press(page, "Enter")
    await expect(page.getByRole("heading", { name: "Minesweeper" })).toBeVisible()
    await expect(page.getByRole("button", { name: "HIGHSCORES" })).toBeFocused()
  })
})

test.describe("Keyboard regressions", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  /** Close the lose popup, restart with the same mines and win by right-clicking every mine. */
  async function restartAndWin(page: Page) {
    await press(page, "Escape")
    await placeMines(page, "10 x 10", TOP_ROWS_MINES)
    await page.getByRole("button", { name: "RESTART" }).click()
    for (const [r, c] of TOP_ROWS_MINES) await cell(page, r, c).click({ button: "right" })
    const dialog = page.getByRole("dialog", { name: "You Win!" })
    await expect(dialog).toBeVisible({ timeout: 5_000 })
    return dialog
  }

  test("Space on a mine does not also press the lose popup's button", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, " ")
    const lost = page.getByRole("dialog", { name: "You Lost" })
    await expect(lost.getByRole("button", { name: "SUBMIT" })).toBeFocused()

    const won = await restartAndWin(page)
    await expect(won.getByText(LENGTH_ERROR)).toHaveCount(0)
  })

  test("SUBMIT in the lose popup leaves no username error for the next win", async ({ page }) => {
    await startGame(page, "10 x 10", TOP_ROWS_MINES)
    await cell(page, 0, 0).click()
    await page.getByRole("dialog", { name: "You Lost" }).getByRole("button", { name: "SUBMIT" }).click()

    const won = await restartAndWin(page)
    await expect(won.getByText(LENGTH_ERROR)).toHaveCount(0)
  })

  test("the focused popup button has a visible focus indicator", async ({ page }) => {
    await startKeyboardGame(page)
    await press(page, "Enter")
    const submit = page.getByRole("dialog", { name: "You Lost" }).getByRole("button", { name: "SUBMIT" })
    await expect(submit).toBeFocused()
    await expect(submit).not.toHaveCSS("outline-style", "none")
  })
})

test.describe("Board accessibility", () => {
  test("cells expose their position and state through accessible names", async ({ page }) => {
    await page.goto("/")
    await startGame(page, "10 x 10", TOP_ROWS_MINES)

    const grid = page.getByRole("grid", { name: "Minesweeper board" })
    await expect(grid.getByRole("row")).toHaveCount(10)
    await expect(grid.getByRole("gridcell")).toHaveCount(100)
    await expect(grid.getByRole("gridcell", { name: "Row 3, column 5, hidden" })).toBeVisible()

    // Mouse play updates the names too.
    await cell(page, 0, 0).click({ button: "right" })
    await expect(cell(page, 0, 0)).toHaveAccessibleName("Row 1, column 1, flagged")
    await cell(page, 2, 0).click()
    await expect(cell(page, 2, 0)).toHaveAccessibleName("Row 3, column 1, 2 mines nearby")
  })
})
