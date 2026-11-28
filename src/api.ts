import { formatTime } from "./GameLogic"
import type { HighscoreStore, Score } from "@jacobsen1/game-hub-sdk"

/** Highscores are stored under this game id in the HighscoreStore. */
export const GAME_ID = "minesweeper"

export type Highscore = {
  name: string
  /** Time as mm:ss. */
  score: string
}

const toHighscore = (s: Score): Highscore => ({
  name: s.name,
  score: formatTime(Math.floor(s.value / 60), s.value % 60),
})

/** Highscores for one variant (see scoreVariant: a board size, or a daily on it), fastest first. */
export const getHighscores = async (store: HighscoreStore, variant: string): Promise<Highscore[]> => {
  try {
    const scores = await store.list(GAME_ID, variant)
    return [...scores].sort((a, b) => a.value - b.value).map(toHighscore)
  } catch (err) {
    console.error(err)
    return []
  }
}

/** Stores a winning time (in seconds) for a variant (see scoreVariant). */
export const newHighscore = (
  store: HighscoreStore,
  { name, seconds, variant }: { name: string; seconds: number; variant: string },
): Promise<void> => store.add(GAME_ID, { name, value: seconds, variant, date: new Date().toISOString() })
