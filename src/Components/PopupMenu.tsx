import { Card, CardContent, Stack, ListItemButton, ListItemText, TextField, Typography } from "@mui/material"
import { useState } from "react"
import SentimentVeryDissatisfiedIcon from "@mui/icons-material/SentimentVeryDissatisfied"
import SentimentVerySatisfiedIcon from "@mui/icons-material/SentimentVerySatisfied"
import Modal from "react-modal"
import { newHighscore } from "../api"
import { useHighscore } from "../hub/HighscoreContext"
import {
  restartGame,
  selectBoardSize,
  selectDaily,
  selectGameState,
  selectMenuIsOpen,
  selectMinutes,
  selectSeconds,
  toggleMenu,
} from "../Redux/gameSlice"
import { useAppDispatch, useAppSelector, useAppStore } from "../Redux/store"
import { scoreVariant } from "../daily"
import { blueButtonSx, titleSx } from "./styles"
Modal.setAppElement("#root")

const customStyles = {
  content: {
    // 30vw on desktop, at least 360 px, but never wider or taller than a phone screen.
    width: "max(30vw, min(360px, 100vw - 32px))",
    maxWidth: "500px",
    height: "60vh",
    maxHeight: "calc(100vh - 32px)",
    top: "50%",
    left: "50%",
    right: "auto",
    bottom: "auto",
    marginRight: "-50%",
    padding: "0px",
    transform: "translate(-50%, -50%)",
  },
}

// Capped in height so the username field and SUBMIT still fit on short screens.
const iconStyle = { width: "60%", height: "100%", maxHeight: "25vh" }

const submitButtonSx = {
  ...blueButtonSx,
  width: "90%",
  flexGrow: 0,
  marginTop: "20px",
  height: "56px",
  textAlign: "center",
}

export const PopupMenu = () => {
  const dispatch = useAppDispatch()
  const store = useAppStore()
  const highscores = useHighscore()
  const menuIsOpen = useAppSelector(selectMenuIsOpen)
  const won = useAppSelector(selectGameState) === "won"
  const title = won ? "You Win!" : "You Lost"
  const [username, setUsername] = useState("")
  const [helperText, setHelperText] = useState("")

  const submit = () => {
    // There is no username field after a loss; validating would leave an error behind
    // that shows up under the field on the next win.
    if (!won) return
    if (!(username.length > 0 && username.length < 16)) {
      setHelperText("Length must be between 0 and 16")
      return
    }
    // Read the time when submitting instead of re-rendering the popup on every tick.
    const state = store.getState()
    newHighscore(highscores, {
      name: username,
      seconds: selectMinutes(state) * 60 + selectSeconds(state),
      variant: scoreVariant(selectBoardSize(state), selectDaily(state)),
    })
      .then(() => {
        dispatch(restartGame())
        setHelperText("")
        setUsername("")
      })
      .catch((error: unknown) => {
        console.error(error)
      })
  }

  return (
    <Modal
      isOpen={menuIsOpen}
      style={customStyles}
      contentLabel={title}
      // The popup is portalled outside .game-minesweeper; this class scopes its CSS.
      portalClassName="ReactModalPortal game-minesweeper-modal"
      onRequestClose={() => dispatch(toggleMenu())}
    >
      <Card style={{ width: "100%", height: "100%", textAlign: "center" }}>
        <CardContent>
          <Typography variant="h2" sx={titleSx}>
            {title}
          </Typography>
        </CardContent>
        {/* A form so Enter in the username field submits. */}
        <Stack
          component="form"
          noValidate
          direction="column"
          sx={{ justifyContent: "center", alignItems: "center" }}
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {won ? <SentimentVerySatisfiedIcon style={iconStyle} /> : <SentimentVeryDissatisfiedIcon style={iconStyle} />}
          {won && (
            <TextField
              onChange={(e) => setUsername(e.target.value)}
              required
              autoFocus
              style={{ width: "90%" }}
              id="outlined-basic"
              label="Username"
              variant="outlined"
              helperText={helperText}
            />
          )}

          {/* Without the username field, focus the button so the popup is usable from the keyboard. */}
          <ListItemButton sx={submitButtonSx} onClick={submit} autoFocus={!won}>
            <ListItemText primary="SUBMIT" />
          </ListItemButton>
        </Stack>
      </Card>
    </Modal>
  )
}
