import { test as base, expect, type Page } from "@playwright/test"
import type { Score } from "@jacobsen1/game-hub-sdk"
import { BOARD_SIZES, getBoardGeometry } from "../src/GameLogic"

/** localStorage key the game (and the game hub) keeps Minesweeper highscores under. */
export const HIGHSCORE_KEY = "game-hub:highscore:minesweeper"

export type BoardLabel = "16 x 30" | "16 x 16" | "10 x 10"

/** Rows, columns and mine count for a board, taken from the app's own board table. */
export const boardGeometry = (label: BoardLabel) => getBoardGeometry(BOARD_SIZES.find((b) => b.label === label)!.id)

const at = "2026-11-28T12:00:00.000Z"

type Fixtures = {
  /**
   * Highscores stored in localStorage before the page loads (value = seconds,
   * variant = board size id). Wrapped in an object because Playwright reads a
   * two-item array option as [value, options].
   */
  seed: { highscores: Score[] }
}

export const test = base.extend<Fixtures>({
  // An option, so a test can override it with test.use({ seed: { highscores: [...] } }).
  seed: [
    {
      highscores: [
        { name: "alice", value: 83, variant: "3", date: at },
        { name: "bob", value: 125, variant: "3", date: at },
        { name: "carol", value: 600, variant: "1", date: at },
      ],
    },
    { option: true },
  ],
  page: async ({ page, seed }, use) => {
    // Seed once per test (not on every reload), so scores added during a test persist.
    await page.addInitScript(
      ({ key, scores }) => {
        if (!sessionStorage.getItem("seeded")) {
          localStorage.setItem(key, JSON.stringify(scores))
          sessionStorage.setItem("seeded", "1")
        }
      },
      { key: HIGHSCORE_KEY, scores: seed.highscores },
    )
    await use(page)
  },
})

/** Highscores currently stored by the game. */
export const storedScores = (page: Page): Promise<Score[]> =>
  page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? "[]"), HIGHSCORE_KEY)

export { expect }

export const cell = (page: Page, row: number, col: number) => page.getByTestId(`cell-${row}-${col}`)

/** All board cells, optionally filtered on whether they are opened. */
export const cells = (page: Page, opened?: boolean) =>
  opened === undefined
    ? page.getByTestId(/^cell-/)
    : page.locator(`[data-testid^="cell-"][data-opened="${opened}"]`)

/**
 * Expand the PLAY or HIGHSCORES sub-menu and wait for its MUI Collapse animation to
 * finish, otherwise clicks can land while the options are still moving.
 */
export async function openMenu(page: Page, name: "PLAY" | "HIGHSCORES") {
  await page.getByRole("button", { name }).click()
  await expect(page.locator(".MuiCollapse-entered")).toHaveCount(1)
}

/**
 * Make the next game on a `label` board place its mines at `mines`: the game draws
 * `Math.random()` twice per mine (row, then column), so we feed it a matching queue and
 * fall back to the real implementation afterwards. Call it before starting the game.
 */
export async function placeMines(page: Page, label: BoardLabel, mines: Array<[number, number]>) {
  const { numRows, numCols, numBombs } = boardGeometry(label)
  if (mines.length !== numBombs) {
    throw new Error(`${label} needs exactly ${numBombs} mines, got ${mines.length}`)
  }
  const queue = mines.flatMap(([r, c]) => [(r + 0.5) / numRows, (c + 0.5) / numCols])
  await page.evaluate((values) => {
    const original = Math.random
    const pending = [...values]
    Math.random = () => (pending.length > 0 ? pending.shift()! : original())
  }, queue)
}

/** Start a game with the given board size, optionally with the mines at fixed positions. */
export async function startGame(page: Page, label: BoardLabel, mines?: Array<[number, number]>) {
  const { numRows, numCols } = boardGeometry(label)
  await openMenu(page, "PLAY")
  if (mines) await placeMines(page, label, mines)
  await page.getByRole("button", { name: label }).click()
  await expect(cells(page)).toHaveCount(numRows * numCols)
}

/** 15 mines for a 10 x 10 board: the whole first row and the first half of the second row. */
export const TOP_ROWS_MINES: Array<[number, number]> = [
  ...Array.from({ length: 10 }, (_, c) => [0, c] as [number, number]),
  ...Array.from({ length: 5 }, (_, c) => [1, c] as [number, number]),
]

/** Start a 10 x 10 game with TOP_ROWS_MINES, flag every mine and return the win dialog. */
export async function winGame(page: Page) {
  await startGame(page, "10 x 10", TOP_ROWS_MINES)
  for (const [r, c] of TOP_ROWS_MINES) {
    await cell(page, r, c).click({ button: "right" })
  }
  await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 0")
  const dialog = page.getByRole("dialog")
  await expect(dialog.getByRole("heading", { name: "You Win!" })).toBeVisible({ timeout: 5_000 })
  return dialog
}
