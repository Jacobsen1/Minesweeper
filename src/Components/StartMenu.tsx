import { Card, CardContent, Divider, IconButton, List, Stack, ListItemButton, ListItemText, Typography } from "@mui/material"
import { Fragment, useEffect, useState } from "react"
import ArrowBackIcon from "@mui/icons-material/ArrowBack"
import { getHighscores, Highscore } from "../api"
import { useHighscore } from "../hub/HighscoreContext"
import { BoardSize } from "../GameLogic"
import { selectDaily, setBoardSize, setGameState } from "../Redux/gameSlice"
import { useAppDispatch, useAppSelector } from "../Redux/store"
import { scoreVariant } from "../daily"
import { HighscoreList } from "./HighscoreList"
import { CollapseMenu } from "./CollapseMenu"
import { blueButtonSx, titleSx } from "./styles"
// Imported (not from public/) so the URL points at this game's server, also in the game hub.
import backgroundUrl from "../assets/minesweeperbg.jpg"

type SubMenu = "play" | "highscores"

const SUB_MENUS: Array<{ key: SubMenu; label: string }> = [
  { key: "play", label: "PLAY" },
  { key: "highscores", label: "HIGHSCORES" },
]

export const StartMenu = () => {
  const dispatch = useAppDispatch()
  const [openMenu, setOpenMenu] = useState<SubMenu | null>(null)
  const [showHighscore, setShowHighscore] = useState(false)

  const store = useHighscore()
  const [highscore, setHighscore] = useState<Highscore[]>([])
  const [highscoreType, setHighscoreType] = useState<BoardSize | 0>(0)
  // In a daily the lists show the daily's scores.
  const daily = useAppSelector(selectDaily)

  useEffect(() => {
    if (highscoreType > 0) {
      getHighscores(store, scoreVariant(highscoreType, daily)).then(setHighscore)
    }
  }, [store, highscoreType, daily])

  const onSelect = (menu: SubMenu) => (boardSize: BoardSize) => {
    if (menu === "play") {
      dispatch(setBoardSize(boardSize))
      dispatch(setGameState("running"))
    } else {
      setHighscoreType(boardSize)
      setShowHighscore(true)
    }
  }

  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        height: "100%",
        backgroundImage: `url(${backgroundUrl})`,
      }}
    >
      <Card
        data-testid="start-menu"
        sx={{
          // 30vw on desktop, at least 360 px, but never wider than a phone screen.
          width: "max(30vw, min(360px, 100% - 32px))",
          boxSizing: "border-box",
          minHeight: "50vh",
          padding: { xs: "8px", sm: "20px" },
          backgroundColor: "#e3e3e3",
          position: "relative",
        }}
      >
        {showHighscore && (
          <IconButton
            aria-label="back"
            autoFocus
            sx={{ position: "absolute", left: "0", top: "0" }}
            onClick={() => setShowHighscore(false)}
          >
            <ArrowBackIcon />
          </IconButton>
        )}
        <CardContent>
          <Stack direction="column" sx={{ justifyContent: "center", alignItems: "center" }}>
            <Typography
              variant="h2"
              sx={titleSx}
              style={{ marginBottom: "10px", marginTop: "-10px" }}
            >
              {showHighscore ? "Highscores" : "Minesweeper"}
            </Typography>
            <List style={{ width: "100%", maxHeight: "384px", overflow: "auto" }} disablePadding>
              {showHighscore ? (
                <HighscoreList highscores={highscore} />
              ) : (
                SUB_MENUS.map(({ key, label }) => (
                  <Fragment key={key}>
                    <ListItemButton
                      // These only mount when coming back from the highscores, so focus
                      // returns to the sub-menu that was used.
                      autoFocus={openMenu === key}
                      sx={{ ...blueButtonSx, height: "70px" }}
                      onClick={() => setOpenMenu((current) => (current === key ? null : key))}
                    >
                      <ListItemText
                        primary={label}
                        sx={{ textAlign: "center" }}
                        slotProps={{ primary: { variant: "h5" } }}
                      />
                    </ListItemButton>
                    <Divider />
                    <CollapseMenu open={openMenu === key} onSelect={onSelect(key)} />
                    <Divider />
                  </Fragment>
                ))
              )}
            </List>
          </Stack>
        </CardContent>
      </Card>
    </div>
  )
}
