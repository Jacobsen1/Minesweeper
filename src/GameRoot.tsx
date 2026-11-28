import "./index.css"

import { useLayoutEffect } from "react"
import { Provider } from "react-redux"
import App from "./App"
import type { GameContext } from "@jacobsen1/game-hub-sdk"
import { HighscoreProvider } from "./hub/HighscoreContext"
import { store } from "./Redux/store"
import { setDaily } from "./Redux/gameSlice"
import { readDaily } from "./daily"

/** Everything the game needs around <App/>, shared by the standalone page and the hub. */
export default function GameRoot({ ctx }: { ctx: GameContext }) {
  const daily = readDaily(ctx)
  // The store outlives a mount in the hub, so going between the daily and normal play starts over.
  useLayoutEffect(() => {
    store.dispatch(setDaily(daily ?? null))
  }, [daily])
  return (
    <Provider store={store}>
      <HighscoreProvider store={ctx.highscore}>
        <div className="game-minesweeper">
          <App />
        </div>
      </HighscoreProvider>
    </Provider>
  )
}
