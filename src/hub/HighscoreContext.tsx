import { createLocalStorageStore, type HighscoreStore } from "@jacobsen1/game-hub-sdk"
import { createContext, useContext, type ReactNode } from "react"

const HighscoreContext = createContext<HighscoreStore>(createLocalStorageStore())

/** Provides the HighscoreStore from the game hub, or the standalone localStorage one. */
export const HighscoreProvider = ({ store, children }: { store: HighscoreStore; children: ReactNode }) => (
  <HighscoreContext value={store}>{children}</HighscoreContext>
)

export const useHighscore = () => useContext(HighscoreContext)
