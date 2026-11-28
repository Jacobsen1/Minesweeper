import { Grid, List, ListItemButton, ListItemText, Typography } from "@mui/material"
import { formatTime } from "../GameLogic"
import {
  restartGame,
  selectBombsLeft,
  selectFlagMode,
  selectMinutes,
  selectSeconds,
  setGameState,
  toggleFlagMode,
} from "../Redux/gameSlice"
import { useAppDispatch, useAppSelector } from "../Redux/store"
import { greyButtonSx, peachButtonSx } from "./styles"

const topButtonSx = {
  ...greyButtonSx,
  margin: "4px",
  textAlign: "center",
  // 130 px wide, shrinking so all three buttons fit next to each other on a phone.
  flex: "0 1 130px",
  minWidth: 0,
}

// On phones the timer and bomb counter share the first row and the buttons get their own.
const statusSx = { order: { xs: 1, sm: 0 } }
// Smaller than h5 on phones, MUI's default h5 size from the sm breakpoint up.
const statusTextSx = { fontSize: { xs: "1.25rem", sm: "1.5rem" } }

export const TopBoard = () => {
  const dispatch = useAppDispatch()
  const bombsLeft = useAppSelector(selectBombsLeft)
  const minutes = useAppSelector(selectMinutes)
  const seconds = useAppSelector(selectSeconds)
  const flagMode = useAppSelector(selectFlagMode)

  return (
    <Grid
      container
      direction="row"
      sx={{ justifyContent: "center", alignItems: "center", padding: { xs: "8px 0", sm: "20px 0" } }}
      style={{ backgroundColor: "#2c8fb5" }}
    >
      <Grid size={{ xs: 6, sm: "grow" }} sx={statusSx}>
        <Typography variant="h5" data-testid="timer" sx={statusTextSx}>
          {"Time: " + formatTime(minutes, seconds)}
        </Typography>
      </Grid>
      <Grid size={{ xs: 12, sm: 6 }} sx={{ order: { xs: 2, sm: 0 } }}>
        <List sx={{ display: "flex", flexDirection: "row", padding: 0, justifyContent: "center" }}>
          <ListItemButton sx={topButtonSx} onClick={() => dispatch(restartGame())}>
            <ListItemText primary="RESTART" />
          </ListItemButton>
          <ListItemButton sx={topButtonSx} onClick={() => dispatch(setGameState("startup"))}>
            <ListItemText primary="MENU" />
          </ListItemButton>
          {/* While on, a click or tap flags instead of opening: for touch screens. */}
          <ListItemButton
            sx={{ ...topButtonSx, ...(flagMode && peachButtonSx) }}
            aria-pressed={flagMode}
            onClick={() => dispatch(toggleFlagMode())}
          >
            <ListItemText primary="FLAG MODE" />
          </ListItemButton>
        </List>
      </Grid>
      <Grid size={{ xs: 6, sm: "grow" }} sx={statusSx}>
        <Typography variant="h5" data-testid="bombs-left" sx={statusTextSx}>
          {"Bombs left: " + bombsLeft}
        </Typography>
      </Grid>
    </Grid>
  )
}
