import React from 'react';
import { CELL_QUEEN, CELL_X, type CellState } from '../engine/types';

interface CellProps {
  row: number;
  col: number;
  size: number;
  regionId: number;
  state: CellState;
  borderTop: boolean;
  borderRight: boolean;
  borderBottom: boolean;
  borderLeft: boolean;
  isConflictQueen: boolean;
  isConflictZone: boolean;
  isHintFlash: boolean;
  isWon: boolean;
}

export const Cell: React.FC<CellProps> = React.memo(
  ({
    row,
    col,
    size,
    regionId,
    state,
    borderTop,
    borderRight,
    borderBottom,
    borderLeft,
    isConflictQueen,
    isConflictZone,
    isHintFlash,
    isWon,
  }) => {
    const colorVar = `var(--region-${regionId % 10})`;
    const thick = '2.5px solid var(--board-region-border)';
    const thin = '1px solid var(--board-cell-divider)';

    const style: React.CSSProperties = {
      backgroundColor: colorVar,
      borderTop: row === 0 ? 'none' : borderTop ? thick : thin,
      borderLeft: col === 0 ? 'none' : borderLeft ? thick : thin,
      borderRight: col === size - 1 ? 'none' : borderRight ? thick : 'none',
      borderBottom: row === size - 1 ? 'none' : borderBottom ? thick : 'none',
    };

    const queenScale = size >= 9 ? 'w-[62%] h-[62%]' : 'w-[58%] h-[58%]';
    const xScale = size >= 9 ? 'w-[34%] h-[34%]' : 'w-[32%] h-[32%]';

    return (
      <div
        role="gridcell"
        aria-label={`Row ${row + 1}, Column ${col + 1}, ${
          state === CELL_QUEEN ? 'Queen' : state === CELL_X ? 'Marked X' : 'Empty'
        }${isConflictQueen ? ', rule conflict' : ''}`}
        data-row={row}
        data-col={col}
        style={style}
        className={`relative flex items-center justify-center aspect-square select-none ${
          isHintFlash ? 'animate-hint-pulse' : ''
        }`}
      >
        {/* Red square overlay for conflicting zone cells and violating Queens */}
        {isConflictZone && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 cell-conflict-pattern"
          />
        )}

        {/* Bold solid red square highlight directly on conflicting Queen cells */}
        {isConflictQueen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 border-2"
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.48)',
              borderColor: 'var(--conflict-ring)',
            }}
          />
        )}

        {/* Wrong-placement Hint highlight (points out a mistake without revealing the answer) */}
        {isHintFlash && !isConflictQueen && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 border-[3px]"
            style={{
              backgroundColor: 'rgba(220, 38, 38, 0.28)',
              borderColor: 'var(--conflict-ring)',
            }}
          />
        )}

        {/* X Mark */}
        {state === CELL_X && (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className={`${xScale} pointer-events-none`}
            style={{ color: 'var(--board-x-ink)' }}
          >
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
          </svg>
        )}

        {/* Geometric Queen Crown */}
        {state === CELL_QUEEN && (
          <svg
            viewBox="0 0 32 32"
            fill="none"
            aria-hidden="true"
            className={`${queenScale} pointer-events-none relative z-10 ${
              isWon ? 'animate-win-wave' : 'animate-queen-pop'
            }`}
            style={{
              color: isConflictQueen ? '#FFFFFF' : 'var(--board-queen-ink)',
              animationDelay: isWon ? `${row * 45}ms` : undefined,
            }}
          >
            <path
              d="M5.5 23.5H26.5L28.5 11.5L21.5 16.5L16 8.5L10.5 16.5L3.5 11.5L5.5 23.5Z"
              fill="currentColor"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinejoin="round"
            />
            <rect x="5.5" y="25.5" width="21" height="2.6" rx="1.3" fill="currentColor" />
            <circle cx="3.8" cy="10" r="1.7" fill="currentColor" />
            <circle cx="16" cy="6.6" r="2" fill="currentColor" />
            <circle cx="28.2" cy="10" r="1.7" fill="currentColor" />
          </svg>
        )}
      </div>
    );
  }
);

Cell.displayName = 'Cell';
