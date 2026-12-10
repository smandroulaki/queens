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

export type ThemePreference = 'system' | 'light' | 'dark';

export interface UserPreferences {
  theme: ThemePreference;
  hideTimer: boolean;
  soundEnabled: boolean;
}
