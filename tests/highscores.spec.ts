import { test, expect, cells, openMenu, winGame, storedScores, HIGHSCORE_KEY } from "./fixtures"

test.describe("Highscores", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/")
  })

  test("lists highscores for the selected board size", async ({ page }) => {
    await openMenu(page, "HIGHSCORES")
    await page.getByRole("button", { name: "10 x 10" }).click()

    await expect(page.getByRole("heading", { name: "Highscores" })).toBeVisible()
    const rows = page.getByTestId("highscore-row")
    await expect(rows).toHaveCount(2)
    await expect(rows.nth(0)).toContainText("alice")
    await expect(rows.nth(0)).toContainText("01:23")
    await expect(rows.nth(1)).toContainText("bob")

    await page.getByRole("button", { name: "back" }).click()
    await expect(page.getByRole("heading", { name: "Minesweeper" })).toBeVisible()
  })

  test.describe("fastest first", () => {
    test.use({
      seed: {
        highscores: [
          { name: "slow", value: 300, variant: "3", date: "2026-11-28T12:00:00.000Z" },
          { name: "fast", value: 30, variant: "3", date: "2026-11-28T12:00:00.000Z" },
        ],
      },
    })

    test("lists the fastest time first", async ({ page }) => {
      await openMenu(page, "HIGHSCORES")
      await page.getByRole("button", { name: "10 x 10" }).click()
      const rows = page.getByTestId("highscore-row")
      await expect(rows.nth(0)).toContainText("fast")
      await expect(rows.nth(0)).toContainText("00:30")
      await expect(rows.nth(1)).toContainText("slow")
    })
  })

  test("corrupt highscore storage shows empty list", async ({ page }) => {
    const errors: string[] = []
    page.on("pageerror", (e) => errors.push(e.message))
    await page.evaluate((key) => localStorage.setItem(key, "{not json"), HIGHSCORE_KEY)

    await openMenu(page, "HIGHSCORES")
    await page.getByRole("button", { name: "16 x 16" }).click()
    await expect(page.getByRole("heading", { name: "Highscores" })).toBeVisible()
    await expect(page.getByTestId("highscore-row")).toHaveCount(0)
    expect(errors).toEqual([])
  })

  test("rejects an empty username after winning", async ({ page }) => {
    const dialog = await winGame(page)
    await dialog.getByRole("button", { name: "SUBMIT" }).click()
    await expect(dialog.getByText("Length must be between 0 and 16")).toBeVisible()
    expect(await storedScores(page)).toHaveLength(3)
  })

  test("submits a highscore after winning and starts a new game", async ({ page }) => {
    const dialog = await winGame(page)
    await dialog.getByLabel("Username").fill("tester")
    await dialog.getByRole("button", { name: "SUBMIT" }).click()

    await expect(dialog).toHaveCount(0)
    const added = (await storedScores(page)).filter((s) => s.name === "tester")
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ name: "tester", variant: "3" })
    expect(added[0].value).toBeGreaterThanOrEqual(0)
    expect(Number.isNaN(Date.parse(added[0].date))).toBe(false)

    // A fresh game is running.
    await expect(page.getByTestId("bombs-left")).toHaveText("Bombs left: 15")
    await expect(cells(page, true)).toHaveCount(0)

    // The new score shows up in the highscore list.
    await page.getByRole("button", { name: "MENU" }).click()
    await openMenu(page, "HIGHSCORES")
    await page.getByRole("button", { name: "10 x 10" }).click()
    await expect(page.getByTestId("highscore-row").filter({ hasText: "tester" })).toBeVisible()
  })
})
