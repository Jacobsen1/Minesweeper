# Minesweeper test plan

**Seed:** `tests/seed.spec.ts`

The highscore API (`http://localhost:3001`) is mocked in `tests/fixtures.ts`.
Use `startGameWithMines()` from the fixtures to get a deterministic board.

## 1. Start menu (`tests/start-menu.spec.ts`)

1. **shows the title and main menu** – page title is "Minesweeper", PLAY and HIGHSCORES are visible.
2. **PLAY toggles the board size options** – clicking PLAY shows "16 x 30", "16 x 16" and "10 x 10"; clicking again hides them.
3. **starts a game for each board size** – picking a size renders rows × cols cells, the bomb counter shows 15 % of the cells and the timer starts near 00:00.
4. **MENU returns to the start menu** – the board disappears and the menu is shown again.

## 2. Gameplay (`tests/gameplay.spec.ts`)

Board: 10 x 10 with the 15 mines in row 0 and row 1, columns 0–4.

1. **timer starts counting** – the timer reaches 00:02.
2. **right click toggles a flag** – the flag icon appears, "Bombs left" drops by one, left click does not open a flagged cell, a second right click removes the flag.
3. **clicking a numbered cell opens only that cell** – (2, 0) shows "2" and is the only opened cell.
4. **clicking an empty cell flood-fills** – clicking (9, 9) opens all 85 safe cells and none of the mines.
5. **clicking a mine loses** – "You Lost" dialog, the whole board is revealed with 15 mines, the timer stops after closing the dialog.
6. **RESTART after losing** – no cells are open, the bomb counter is back to 15 and the timer runs again.
7. **flagging every mine wins** – the "You Win!" dialog appears.

## 3. Highscores (`tests/highscores.spec.ts`)

1. **lists highscores for a board size** – HIGHSCORES → "10 x 10" lists the mocked rows; the back arrow returns to the menu.
2. **API unavailable** – the list renders empty instead of crashing.
3. **empty username is rejected** – SUBMIT without a name shows "Length must be between 0 and 16" and nothing is posted.
4. **submit after winning** – the score is POSTed as `{ name, score: "mm:ss", gametype: 3 }`, a new game starts and the new score appears in the list.

## 4. Regressions (`tests/gameplay.spec.ts`, "Gameplay regressions")

1. **left click does not open a flagged empty cell** – a flagged cell with no neighbouring mines stays closed and flagged.
2. **timer restarts when a new game is started from the menu** – MENU → PLAY starts the timer from 00:00 again.

## 5. Keyboard and accessibility (`tests/keyboard.spec.ts`)

Board: the same 10 x 10 mines, placed with `placeMines()` before the game is started from the keyboard.

1. **whole game with the keyboard** – Tab/Enter through the start menu, arrows move focus (clamped at the edges), Enter opens, F flags every mine, the win popup focuses "Username" and Enter submits.
2. **F toggles a flag** – Enter and Space do not open a flagged cell.
3. **Space opens a cell** – flood fill works and the page does not scroll.
4. **losing** – the popup focuses its button, Escape closes it and focus returns to the cell.
5. **visible focus** and **one tab stop** for the board (roving tabindex).
6. **highscores** – the back button gets focus, going back focuses HIGHSCORES.
7. **accessible names** – grid/row/gridcell roles, names like "Row 3, column 1, 2 mines nearby".
8. **regressions** – Space on a mine does not also press the lose popup's button; SUBMIT after a loss leaves no username error for the next win; the focused popup button has a visible outline.

## 6. Touch and phones (`tests/touch.spec.ts`, "phone" project: Pixel 7 with touch, 390 x 844)

Board: the same 10 x 10 mines. Long-presses are real touch events sent through CDP.
The app flags after 400 ms (`LONG_PRESS_MS`) and cancels when the finger drifts more than 10 px; the tests hold for 700 ms.

1. **long-press flags** – a held touch flags the cell without opening it; a second long-press removes the flag.
2. **moving cancels the long-press** – sliding the finger 30 px leaves the cell unflagged and closed.
3. **a tap opens a cell**.
4. **flag mode** – the "FLAG MODE" button (`aria-pressed`) makes a tap toggle a flag; turned off, a tap opens again.
5. **10 x 10 and 16 x 16 fit the phone width** – the board and the top bar buttons are inside the viewport and the page does not scroll sideways.
6. **16 x 30 scrolls inside the board area** – the page does not scroll sideways, the last column can be scrolled to and tapped.
7. **start menu fits the screen** – the card and all its options are inside the viewport.
8. **popups fit the screen** – the lose popup and its SUBMIT button are inside the viewport; a game won with flag mode can be submitted from the popup.
9. **regressions** – a held touch that drifts 12 px (still a tap for the browser) neither flags nor opens; a pen long-press flags; in flag mode a tap on an opened number chords; the win popup fits a landscape phone (844 x 390).
