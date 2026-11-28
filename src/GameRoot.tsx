import "./index.css"

import { Provider } from "react-redux"
import App from "./App"
import type { GameContext } from "@jacobsen1/game-hub-sdk"
import { HighscoreProvider } from "./hub/HighscoreContext"
import { store } from "./Redux/store"

/** Everything the game needs around <App/>, shared by the standalone page and the hub. */
export default function GameRoot({ ctx }: { ctx: GameContext }) {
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
