import { CELL_QUEEN, type CellState, type ValidationResult } from './types';

/**
 * Pure rule validator — NEVER inspects or leaks the hidden solution.
 * Checks only the 4 Queens rules:
 *   1. Exactly 1 Queen per row
 *   2. Exactly 1 Queen per column
 *   3. Exactly 1 Queen per colored region
 *   4. No two Queens touching orthogonally or diagonally (8 neighbors)
 */
export function validateBoard(
  size: number,
  regions: number[][],
  board: CellState[]
): ValidationResult {
  const queens: Array<{ r: number; c: number; idx: number; reg: number }> = [];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const idx = r * size + c;
      if (board[idx] === CELL_QUEEN) {
        queens.push({ r, c, idx, reg: regions[r][c] });
      }
    }
  }

  const conflictingQueens = new Set<number>();
  const conflictingZoneCells = new Set<number>();
  const reasonSet = new Set<string>();

  // 1. Check rows
  const rowCounts = new Map<number, number[]>();
  // 2. Check columns
  const colCounts = new Map<number, number[]>();
  // 3. Check regions
  const regCounts = new Map<number, number[]>();

  for (const q of queens) {
    const rList = rowCounts.get(q.r) ?? [];
    rList.push(q.idx);
    rowCounts.set(q.r, rList);

    const cList = colCounts.get(q.c) ?? [];
    cList.push(q.idx);
    colCounts.set(q.c, cList);

    const regList = regCounts.get(q.reg) ?? [];
    regList.push(q.idx);
    regCounts.set(q.reg, regList);
  }

  for (const [row, idxs] of rowCounts.entries()) {
    if (idxs.length > 1) {
      reasonSet.add('Two queens in the same row');
      for (const idx of idxs) conflictingQueens.add(idx);
      for (let c = 0; c < size; c++) conflictingZoneCells.add(row * size + c);
    }
  }

  for (const [col, idxs] of colCounts.entries()) {
    if (idxs.length > 1) {
      reasonSet.add('Two queens in the same column');
      for (const idx of idxs) conflictingQueens.add(idx);
      for (let r = 0; r < size; r++) conflictingZoneCells.add(r * size + col);
    }
  }

  for (const [reg, idxs] of regCounts.entries()) {
    if (idxs.length > 1) {
      reasonSet.add('Two queens in the same color region');
      for (const idx of idxs) conflictingQueens.add(idx);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) {
          if (regions[r][c] === reg) {
            conflictingZoneCells.add(r * size + c);
          }
        }
      }
    }
  }

  // 4. Check 8-neighbor adjacency (orthogonal or diagonal)
  for (let i = 0; i < queens.length; i++) {
    for (let j = i + 1; j < queens.length; j++) {
      const a = queens[i];
      const b = queens[j];
      if (Math.abs(a.r - b.r) <= 1 && Math.abs(a.c - b.c) <= 1) {
        reasonSet.add('Queens cannot touch');
        conflictingQueens.add(a.idx);
        conflictingQueens.add(b.idx);
        conflictingZoneCells.add(a.idx);
        conflictingZoneCells.add(b.idx);
      }
    }
  }

  const hasConflict = conflictingQueens.size > 0;
  const isSolved = !hasConflict && queens.length === size;

  return {
    hasConflict,
    isSolved,
    queenCount: queens.length,
    conflictingQueens,
    conflictingZoneCells,
    reasons: Array.from(reasonSet),
  };
}

/**
 * Checks whether placing a Queen at (r, c) would violate any rule against
 * already placed Queens on the board.
 */
export function canLegallyPlaceQueen(
  size: number,
  regions: number[][],
  board: CellState[],
  targetR: number,
  targetC: number
): boolean {
  const targetReg = regions[targetR][targetC];
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (r === targetR && c === targetC) continue;
      if (board[r * size + c] !== CELL_QUEEN) continue;
      if (r === targetR || c === targetC) return false;
      if (regions[r][c] === targetReg) return false;
      if (Math.abs(r - targetR) <= 1 && Math.abs(c - targetC) <= 1) return false;
    }
  }
  return true;
}
