import React from "react"
import { Icon } from "@iconify/react"
import mineIcon from "@iconify-icons/mdi/mine"
import flagIcon from "@iconify-icons/dashicons/flag"
import { Cell, NUMBER_COLORS } from "../GameLogic"
import { leftClick, setIsDown, toggleFlag } from "../Redux/gameSlice"
import { useAppDispatch, useAppStore } from "../Redux/store"

interface CellProps {
  cell: Cell
  cellSize: number
  borderSize: number
  /** The board's single tab stop (roving tabindex). */
  isActive: boolean
  /** Stable callbacks from the board, so memoization still works. */
  onFocusCell: (row: number, col: number) => void
  onMove: (row: number, col: number) => void
}

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
}

/** Accessible name, e.g. "Row 3, column 5, 2 mines nearby" (1-based positions). */
const cellLabel = (cell: Cell) => {
  let state = "hidden"
  if (cell.isOpened) {
    const n = cell.neighborMineCount
    state = cell.hasMine ? "mine" : n === 0 ? "empty" : `${n} ${n === 1 ? "mine" : "mines"} nearby`
  } else if (cell.hasFlag) {
    state = "flagged"
  }
  return `Row ${cell.row + 1}, column ${cell.col + 1}, ${state}`
}

const CellComp = ({ cell, cellSize, borderSize, isActive, onFocusCell, onMove }: CellProps) => {
  const dispatch = useAppDispatch()
  // Game state is only needed inside the handlers, so read it on demand instead of
  // subscribing every cell to the store.
  const store = useAppStore()
  const isRunning = () => store.getState().gameState === "running"

  const pos = { i: cell.row, j: cell.col }
  const pressed = cell.isOpened || cell.isDown
  const open = () => {
    if (isRunning()) dispatch(leftClick(pos))
  }
  const flag = () => {
    if (isRunning()) dispatch(toggleFlag(pos))
  }
  // Leave browser shortcuts such as Ctrl+F alone.
  const hasModifier = (e: React.KeyboardEvent) => e.ctrlKey || e.metaKey || e.altKey
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (hasModifier(e)) return
    const arrow = ARROWS[e.key]
    if (arrow) {
      onMove(cell.row + arrow[0], cell.col + arrow[1])
    } else if (e.key === "Enter") {
      open()
    } else if (e.key === "f" || e.key === "F") {
      flag()
    } else if (e.key !== " ") {
      return
    }
    // Keep arrows and Space from scrolling the page.
    e.preventDefault()
  }
  // Space opens on keyup, like a native button: opening on keydown can show the lose
  // popup, whose focused button would then receive the keyup as a click.
  const onKeyUp = (e: React.KeyboardEvent) => {
    if (e.key === " " && !hasModifier(e)) open()
  }
  const setDown = (isDown: boolean) => (e: React.MouseEvent) => {
    if (e.button === 0 && isRunning()) dispatch(setIsDown({ ...pos, isDown }))
  }

  return (
    <div
      role="gridcell"
      aria-label={cellLabel(cell)}
      tabIndex={isActive ? 0 : -1}
      data-testid={`cell-${cell.row}-${cell.col}`}
      data-opened={cell.isOpened}
      data-flagged={cell.hasFlag}
      style={{
        fontSize: "35px",
        lineHeight: cellSize + "px",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        ...(pressed
          ? {
              backgroundColor: "darkGray",
              boxShadow: "1px 1px black inset",
              width: cellSize,
              height: cellSize,
            }
          : {
              backgroundColor: "#c7c7c7",
              borderLeft: `${borderSize}px solid #e6e6e6`,
              borderTop: `${borderSize}px solid #e6e6e6`,
              borderRight: `${borderSize}px solid #808080`,
              borderBottom: `${borderSize}px solid #808080`,
              width: cellSize - 2 * borderSize,
              height: cellSize - 2 * borderSize,
            }),
      }}
      onContextMenu={(e) => {
        e.preventDefault()
        flag()
      }}
      onClick={open}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onFocus={() => onFocusCell(cell.row, cell.col)}
      onMouseDown={setDown(true)}
      onMouseUp={setDown(false)}
      // Releasing only does something for pressed or opened (non-flagged) cells.
      onMouseLeave={!cell.hasFlag && pressed ? setDown(false) : undefined}
    >
      {cell.isOpened ? (
        cell.hasMine ? (
          <Icon icon={mineIcon} data-testid="mine" />
        ) : (
          cell.neighborMineCount > 0 && (
            <span style={{ color: NUMBER_COLORS[cell.neighborMineCount] }}>{cell.neighborMineCount}</span>
          )
        )
      ) : (
        cell.hasFlag && <Icon icon={flagIcon} data-testid="flag" />
      )}
    </div>
  )
}

export const MemoizedCell = React.memo(CellComp)
