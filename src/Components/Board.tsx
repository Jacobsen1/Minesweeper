import { Box } from "@mui/material"
import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { BoardSize, getBoardGeometry } from "../GameLogic"
import { selectBoardSize, selectCells } from "../Redux/gameSlice"
import { useAppSelector } from "../Redux/store"
import { MemoizedCell } from "./Cell"

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

/** Cells never shrink below this; a board that still does not fit scrolls inside its area. */
const MIN_CELL_SIZE = 22

/** Width of the element's content box, kept up to date. */
function useContentWidth(ref: RefObject<HTMLElement | null>) {
  const [width, setWidth] = useState<number | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    setWidth(el.clientWidth)
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

export const Board = () => {
  const cells = useAppSelector(selectCells)
  const boardSize = useAppSelector(selectBoardSize)
  const geometry = getBoardGeometry(boardSize as BoardSize)
  const { numRows, numCols } = geometry

  // Shrink the cells to fit narrow screens (phones), down to MIN_CELL_SIZE.
  const areaRef = useRef<HTMLDivElement>(null)
  const areaWidth = useContentWidth(areaRef)
  const fitted = areaWidth === null ? geometry.cellSize : Math.floor(areaWidth / numCols)
  const cellSize = Math.max(MIN_CELL_SIZE, Math.min(geometry.cellSize, fitted))

  // Roving tabindex: only the active cell is in the tab order, arrow keys move it.
  const [active, setActive] = useState({ row: 0, col: 0 })
  const gridRef = useRef<HTMLDivElement>(null)
  const cellElement = (row: number, col: number) =>
    gridRef.current?.children[row]?.children[col] as HTMLElement | undefined

  const onFocusCell = useCallback((row: number, col: number) => setActive({ row, col }), [])
  const onMove = useCallback(
    (row: number, col: number) => cellElement(clamp(row, numRows - 1), clamp(col, numCols - 1))?.focus(),
    [numRows, numCols]
  )

  // Move focus onto the board once it has cells, so a game started from the
  // keyboard can be played right away.
  const hasCells = cells.length > 0
  useEffect(() => {
    if (hasCells) cellElement(0, 0)?.focus()
  }, [hasCells])

  return (
    <div
      ref={areaRef}
      data-testid="board-area"
      style={{
        backgroundColor: "#c7c7c7",
        flex: 1,
        minHeight: 0,
        // A board wider or taller than the screen scrolls here, not the whole page.
        overflow: "auto",
        // A vertical scrollbar appearing must not change the width the cells fit to.
        scrollbarGutter: "stable",
      }}
    >
      <Box
        ref={gridRef}
        role="grid"
        aria-label="Minesweeper board"
        data-testid="board"
        // Auto margins centre the board but drop to 0 when it overflows, so it
        // scrolls from its left edge.
        sx={{ position: "relative", margin: "0 auto", display: "grid" }}
        style={{
          gridTemplateColumns: `repeat(${numCols}, 1fr)`,
          gridTemplateRows: `repeat(${numRows}, 1fr)`,
          width: cellSize * numCols,
          height: cellSize * numRows,
        }}
      >
        {cells.map((row, r) => (
          // `display: contents` keeps the cells laid out by the board's CSS grid.
          <div role="row" key={r} style={{ display: "contents" }}>
            {row.map((cell) => (
              <MemoizedCell
                cell={cell}
                cellSize={cellSize}
                isActive={cell.row === active.row && cell.col === active.col}
                onFocusCell={onFocusCell}
                onMove={onMove}
                key={cell.col}
              />
            ))}
          </div>
        ))}
      </Box>
    </div>
  )
}
