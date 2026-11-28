import React, { useEffect, useRef } from "react"
import { Icon } from "@iconify/react"
import mineIcon from "@iconify-icons/mdi/mine"
import flagIcon from "@iconify-icons/dashicons/flag"
import { Cell, NUMBER_COLORS } from "../GameLogic"
import { leftClick, setIsDown, toggleFlag } from "../Redux/gameSlice"
import { useAppDispatch, useAppStore } from "../Redux/store"

interface CellProps {
  cell: Cell
  cellSize: number
  /** The board's single tab stop (roving tabindex). */
  isActive: boolean
  /** Stable callbacks from the board, so memoization still works. */
  onFocusCell: (row: number, col: number) => void
  onMove: (row: number, col: number) => void
}

/** How long a finger must rest on a cell to flag it, and how far it may drift meanwhile. */
const LONG_PRESS_MS = 400
const LONG_PRESS_SLOP_PX = 10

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

const CellComp = ({ cell, cellSize, isActive, onFocusCell, onMove }: CellProps) => {
  const dispatch = useAppDispatch()
  // Game state is only needed inside the handlers, so read it on demand instead of
  // subscribing every cell to the store.
  const store = useAppStore()
  const isRunning = () => store.getState().gameState === "running"

  const pos = { i: cell.row, j: cell.col }
  const pressed = cell.isOpened || cell.isDown
  const borderSize = Math.ceil(cellSize * 0.15)
  const open = () => {
    if (isRunning()) dispatch(leftClick(pos))
  }
  const flag = () => {
    if (isRunning()) dispatch(toggleFlag(pos))
  }

  // Long-press to flag on touch screens and with a pen: iOS Safari fires no
  // contextmenu on long-press.
  const longPress = useRef<{ timer: number; x: number; y: number } | null>(null)
  // Set once a long-press has flagged, or was cancelled by the finger drifting, so
  // the click or contextmenu that may still follow the same press does nothing.
  const pressHandled = useRef(false)
  const cancelLongPress = () => {
    if (longPress.current) clearTimeout(longPress.current.timer)
    longPress.current = null
  }
  useEffect(() => cancelLongPress, [])
  const onPointerDown = (e: React.PointerEvent) => {
    pressHandled.current = false
    cancelLongPress()
    if (e.pointerType === "mouse") return
    const timer = window.setTimeout(() => {
      longPress.current = null
      pressHandled.current = true
      // A pen also sends mousedown, which pressed the cell; a pressed cell takes no flag.
      if (isRunning()) dispatch(setIsDown({ ...pos, isDown: false }))
      flag()
    }, LONG_PRESS_MS)
    longPress.current = { timer, x: e.clientX, y: e.clientY }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const start = longPress.current
    if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > LONG_PRESS_SLOP_PX) {
      cancelLongPress()
      pressHandled.current = true
    }
  }
  const onClick = () => {
    if (pressHandled.current) {
      pressHandled.current = false
    } else if (store.getState().flagMode && !cell.isOpened) {
      flag()
    } else {
      // Also chords on an opened number, in flag mode too.
      open()
    }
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
        fontSize: Math.min(35, Math.round(cellSize * 0.7)),
        // No iOS callout menu on long-press.
        WebkitTouchCallout: "none",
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
        // On Android a long-press also fires contextmenu; the timer handles it.
        if (!pressHandled.current && !longPress.current) flag()
      }}
      onClick={onClick}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={cancelLongPress}
      onPointerCancel={cancelLongPress}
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
