import { createContext, useContext, type ReactNode } from "react"
import type { HighscoreStore } from "./contract"
import { localStore } from "./localStore"

const HighscoreContext = createContext<HighscoreStore>(localStore)

/** Provides the HighscoreStore from the game hub, or the standalone localStorage one. */
export const HighscoreProvider = ({ store, children }: { store: HighscoreStore; children: ReactNode }) => (
  <HighscoreContext value={store}>{children}</HighscoreContext>
)

export const useHighscore = () => useContext(HighscoreContext)
