import "./App.css"

import { useAppSelector } from "./Redux/store"
import { Chip } from "@mui/material"
import { selectDaily, selectGameState } from "./Redux/gameSlice"
import { StartMenu } from "./Components/StartMenu"
import { Game } from "./Components/Game"

function App() {
  const gameState = useAppSelector(selectGameState)
  const daily = useAppSelector(selectDaily)

  return (
    <div className="App">
      {daily && (
        <Chip
          data-testid="daily-badge"
          label={`Daily ${daily.date}`}
          color="secondary"
          size="small"
          // Out of the flow, so the board keeps its fitted size; clicks go through to the cells below.
          sx={{ position: "absolute", bottom: 8, left: 8, zIndex: 1, pointerEvents: "none" }}
        />
      )}
      {gameState !== "startup" ? <Game /> : <StartMenu />}
    </div>
  )
}

export default App

//TODO
/*
- MAKE A VARIABLE FOR EVERY BOMB GENERATED FOR FASTER LOSE AND SHOW THE ENITRE MAP WHEN WINNING
- SHOW WHAT CELL WAS FLAGGED WRONG WHEN LOSING
 */
