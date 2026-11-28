import { formatTime } from "./GameLogic"
import type { HighscoreStore, Score } from "@jacobsen1/game-hub-sdk"

/** Highscores are stored under this game id in the HighscoreStore. */
export const GAME_ID = "minesweeper"

export type Highscore = {
  name: string
  /** Time as mm:ss. */
  score: string
  gametype: number
}

const toHighscore = (s: Score): Highscore => ({
  name: s.name,
  score: formatTime(Math.floor(s.value / 60), s.value % 60),
  gametype: Number(s.variant),
})

/** Highscores for one board size, fastest first. */
export const getHighscores = async (store: HighscoreStore, gametype: number): Promise<Highscore[]> => {
  try {
    const scores = await store.list(GAME_ID, String(gametype))
    return [...scores].sort((a, b) => a.value - b.value).map(toHighscore)
  } catch (err) {
    console.error(err)
    return []
  }
}

/** Stores a winning time (in seconds) for a board size. */
export const newHighscore = (
  store: HighscoreStore,
  { name, seconds, gametype }: { name: string; seconds: number; gametype: number },
): Promise<void> =>
  store.add(GAME_ID, { name, value: seconds, variant: String(gametype), date: new Date().toISOString() })
