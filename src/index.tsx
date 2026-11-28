import { createLocalStorageStore } from "@jacobsen1/game-hub-sdk"
import { createRoot } from "react-dom/client"
import GameRoot from "./GameRoot"

createRoot(document.getElementById("root")!).render(
  <GameRoot ctx={{ highscore: createLocalStorageStore(), basePath: import.meta.env.BASE_URL }} />
)
