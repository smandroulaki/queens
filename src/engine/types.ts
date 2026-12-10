export type CellState = 0 | 1 | 2;

export const CELL_EMPTY: CellState = 0;
export const CELL_X: CellState = 1;
export const CELL_QUEEN: CellState = 2;

export type Difficulty = 'easy' | 'medium' | 'hard';
export type GameMode = Difficulty | 'endless';

export interface Puzzle {
  id: string;
  number?: number;
  size: number;
  regions: number[][];
  /** solution[row] = col */
  solution: number[];
  difficulty: GameMode;
  logicTier?: 1 | 2 | 3;
}

export interface CompactPackPuzzle {
  id: string;
  n: number;
  s: number;
  /** Row-major flattened region IDs (length s*s) */
  r: number[];
  /** Solution column per row (length s) */
  sol: number[];
  t: 1 | 2 | 3;
}

export function unpackPuzzle(item: CompactPackPuzzle, difficulty: Difficulty): Puzzle {
  const regions: number[][] = [];
  for (let row = 0; row < item.s; row++) {
    regions.push(item.r.slice(row * item.s, (row + 1) * item.s));
  }
  return {
    id: item.id,
    number: item.n,
    size: item.s,
    regions,
    solution: item.sol,
    difficulty,
    logicTier: item.t,
  };
}

export interface ValidationResult {
  hasConflict: boolean;
  isSolved: boolean;
  queenCount: number;
  conflictingQueens: Set<number>;
  conflictingZoneCells: Set<number>;
  reasons: string[];
}

export interface SavedBoardSession {
  puzzle: Puzzle;
  board: CellState[];
  history: CellState[][];
  elapsedMs: number;
  hintsUsed: number;
  isWon: boolean;
  updatedAt: number;
}

export interface CompletionRecord {
  puzzleId: string;
  mode: GameMode;
  timeMs: number;
  hintsUsed: number;
  completedAt: string;
}

export interface PendingSyncItem {
  puzzleId: string;
  mode: GameMode;
  timeMs: number;
  hintsUsed: number;
  completedAt: string;
}

export interface PlayerAccount {
  id?: string;
  username: string;
  pinHash: string;
  linkedAt: string;
}

export type ThemePreference = 'system' | 'light' | 'dark';

export interface UserPreferences {
  theme: ThemePreference;
  hideTimer: boolean;
  soundEnabled: boolean;
}
