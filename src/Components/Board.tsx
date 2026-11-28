import { Box, Stack } from "@mui/material"
import { useCallback, useEffect, useRef, useState } from "react"
import { BoardSize, getBoardGeometry } from "../GameLogic"
import { selectBoardSize, selectCells } from "../Redux/gameSlice"
import { useAppSelector } from "../Redux/store"
import { MemoizedCell } from "./Cell"

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max)

export const Board = () => {
  const cells = useAppSelector(selectCells)
  const boardSize = useAppSelector(selectBoardSize)
  const { width, height, cellSize, borderSize, numRows, numCols } = getBoardGeometry(boardSize as BoardSize)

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
    <Stack direction="column" sx={{ alignItems: "center" }} style={{ backgroundColor: "#c7c7c7", height: "100%" }}>
      <div>
        <Box
          ref={gridRef}
          role="grid"
          aria-label="Minesweeper board"
          data-testid="board"
          sx={{ position: "relative", margin: "auto", display: "grid" }}
          style={{
            gridTemplateColumns: `repeat(${numCols}, 1fr)`,
            gridTemplateRows: `repeat(${numRows}, 1fr)`,
            width,
            height,
          }}
        >
          {cells.map((row, r) => (
            // `display: contents` keeps the cells laid out by the board's CSS grid.
            <div role="row" key={r} style={{ display: "contents" }}>
              {row.map((cell) => (
                <MemoizedCell
                  cell={cell}
                  cellSize={cellSize}
                  borderSize={borderSize}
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
    </Stack>
  )
}
