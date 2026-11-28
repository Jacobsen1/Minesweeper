import { createLocalStorageStore } from "@jacobsen1/game-hub-sdk"
import { createRoot } from "react-dom/client"
import GameRoot from "./GameRoot"

// On its own the game has no daily challenge; tests inject one as window.__gameHubDaily.
const daily = (window as { __gameHubDaily?: unknown }).__gameHubDaily

createRoot(document.getElementById("root")!).render(
  <GameRoot ctx={{ highscore: createLocalStorageStore(), basePath: import.meta.env.BASE_URL, ...(daily ? { daily } : {}) }} />
)
