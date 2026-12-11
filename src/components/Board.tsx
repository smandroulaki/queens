import React, { useCallback, useRef } from 'react';
import type { CellState, ValidationResult } from '../engine/types';
import { Cell } from './Cell';

interface BoardProps {
  size: number;
  regions: number[][];
  board: CellState[];
  validation: ValidationResult;
  showConflicts: boolean;
  hintCellIdx: number | null;
  isWon: boolean;
  onCellPointerDown: (idx: number, pointerId: number) => void;
  onBoardPointerMove: (idx: number) => void;
  onBoardPointerUp: () => void;
}

export const Board: React.FC<BoardProps> = ({
  size,
  regions,
  board,
  validation,
  showConflicts,
  hintCellIdx,
  isWon,
  onCellPointerDown,
  onBoardPointerMove,
  onBoardPointerUp,
}) => {
  const gridRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);

  const clientPointToIndex = useCallback(
    (clientX: number, clientY: number): number => {
      const el = gridRef.current;
      if (!el) return -1;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return -1;
      const relX = clientX - rect.left;
      const relY = clientY - rect.top;
      if (relX < 0 || relY < 0 || relX >= rect.width || relY >= rect.height) {
        return -1;
      }
      const col = Math.min(size - 1, Math.max(0, Math.floor((relX / rect.width) * size)));
      const row = Math.min(size - 1, Math.max(0, Math.floor((relY / rect.height) * size)));
      return row * size + col;
    },
    [size]
  );

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      const idx = clientPointToIndex(e.clientX, e.clientY);
      if (idx < 0) return;
      activePointerRef.current = e.pointerId;
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable
      }
      onCellPointerDown(idx, e.pointerId);
    },
    [clientPointToIndex, onCellPointerDown]
  );

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerRef.current !== e.pointerId) return;
      const idx = clientPointToIndex(e.clientX, e.clientY);
      if (idx >= 0) {
        onBoardPointerMove(idx);
      }
    },
    [clientPointToIndex, onBoardPointerMove]
  );

  const finishPointer = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (activePointerRef.current !== e.pointerId) return;
      activePointerRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      onBoardPointerUp();
    },
    [onBoardPointerUp]
  );

  return (
    <div className="w-full max-w-[min(92vw,460px)] lg:max-w-[500px] mx-auto">
      <div
        ref={gridRef}
        role="grid"
        aria-label={`${size} by ${size} Queens puzzle board`}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishPointer}
        onPointerCancel={finishPointer}
        onContextMenu={(e) => e.preventDefault()}
        className="queens-board-surface grid w-full aspect-square rounded-[20px] overflow-hidden"
        style={{
          gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))`,
          border: '4px solid var(--board-outer-border)',
          backgroundColor: 'var(--board-outer-border)',
          boxShadow: '6px 6px 0 var(--brutal-shadow)',
        }}
      >
        {Array.from({ length: size * size }, (_, idx) => {
          const r = Math.floor(idx / size);
          const c = idx % size;
          const reg = regions[r][c];
          const borderTop = r > 0 && regions[r - 1][c] !== reg;
          const borderLeft = c > 0 && regions[r][c - 1] !== reg;
          const borderRight = c < size - 1 && regions[r][c + 1] !== reg;
          const borderBottom = r < size - 1 && regions[r + 1][c] !== reg;

          return (
            <Cell
              key={idx}
              row={r}
              col={c}
              size={size}
              regionId={reg}
              state={board[idx]}
              borderTop={borderTop}
              borderRight={borderRight}
              borderBottom={borderBottom}
              borderLeft={borderLeft}
              isConflictQueen={showConflicts && validation.conflictingQueens.has(idx)}
              isConflictZone={showConflicts && validation.conflictingZoneCells.has(idx)}
              isHintFlash={hintCellIdx === idx}
              isWon={isWon}
            />
          );
        })}
      </div>
    </div>
  );
};
