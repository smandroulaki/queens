import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CELL_EMPTY,
  CELL_QUEEN,
  CELL_X,
  type CellState,
  type CompletionRecord,
  type Puzzle,
  type SavedBoardSession,
} from '../engine/types';
import { validateBoard } from '../engine/validator';
import { playErase, playPlaceQueen, playTapX, playWinChime } from '../utils/sound';
import { loadBoardSession, saveBoardSession, sessionKeyForPuzzle } from './storage';

type DragMode = 'none' | 'paint' | 'erase';

interface UseGameOptions {
  puzzle: Puzzle;
  soundEnabled: boolean;
  onWin: (record: CompletionRecord) => void;
}

export function useGame({ puzzle, soundEnabled, onWin }: UseGameOptions) {
  const sessionKey = sessionKeyForPuzzle(puzzle.id, puzzle.difficulty);

  // Load persisted state for this puzzle if it matches
  const initialSession = useMemo<SavedBoardSession>(() => {
    const saved = loadBoardSession(sessionKey);
    if (
      saved &&
      saved.puzzle.id === puzzle.id &&
      saved.board.length === puzzle.size * puzzle.size
    ) {
      return saved;
    }
    return {
      puzzle,
      board: new Array<CellState>(puzzle.size * puzzle.size).fill(CELL_EMPTY),
      history: [],
      elapsedMs: 0,
      hintsUsed: 0,
      isWon: false,
      updatedAt: Date.now(),
    };
  }, [puzzle, sessionKey]);

  const [board, setBoard] = useState<CellState[]>(initialSession.board);
  const [history, setHistory] = useState<CellState[][]>(initialSession.history);
  const [elapsedMs, setElapsedMs] = useState<number>(initialSession.elapsedMs);
  const [hintsUsed, setHintsUsed] = useState<number>(initialSession.hintsUsed);
  const [isWon, setIsWon] = useState<boolean>(initialSession.isWon);
  const [hintCellIdx, setHintCellIdx] = useState<number | null>(null);
  const [hintNotice, setHintNotice] = useState<string | null>(null);
  const [winModalOpen, setWinModalOpen] = useState<boolean>(false);

  // Refs for synchronous access in pointer handlers & unload persistence
  const boardRef = useRef(board);
  const historyRef = useRef(history);
  const elapsedRef = useRef(elapsedMs);
  const hintsRef = useRef(hintsUsed);
  const isWonRef = useRef(isWon);
  const puzzleRef = useRef(puzzle);
  const soundRef = useRef(soundEnabled);
  const onWinRef = useRef(onWin);

  boardRef.current = board;
  historyRef.current = history;
  elapsedRef.current = elapsedMs;
  hintsRef.current = hintsUsed;
  isWonRef.current = isWon;
  puzzleRef.current = puzzle;
  soundRef.current = soundEnabled;
  onWinRef.current = onWin;

  // Reset local state when puzzle changes
  useEffect(() => {
    const saved = loadBoardSession(sessionKey);
    const fresh: SavedBoardSession =
      saved &&
      saved.puzzle.id === puzzle.id &&
      saved.board.length === puzzle.size * puzzle.size
        ? saved
        : {
            puzzle,
            board: new Array<CellState>(puzzle.size * puzzle.size).fill(CELL_EMPTY),
            history: [],
            elapsedMs: 0,
            hintsUsed: 0,
            isWon: false,
            updatedAt: Date.now(),
          };
    setBoard(fresh.board);
    setHistory(fresh.history);
    setElapsedMs(fresh.elapsedMs);
    setHintsUsed(fresh.hintsUsed);
    setIsWon(fresh.isWon);
    setHintCellIdx(null);
    setHintNotice(null);
    setWinModalOpen(false);
    saveBoardSession(sessionKey, fresh);
  }, [puzzle, sessionKey]);

  const persistNow = useCallback(
    (overrides?: Partial<SavedBoardSession>) => {
      const p = puzzleRef.current;
      const key = sessionKeyForPuzzle(p.id, p.difficulty);
      saveBoardSession(key, {
        puzzle: p,
        board: overrides?.board ?? boardRef.current,
        history: overrides?.history ?? historyRef.current,
        elapsedMs: overrides?.elapsedMs ?? elapsedRef.current,
        hintsUsed: overrides?.hintsUsed ?? hintsRef.current,
        isWon: overrides?.isWon ?? isWonRef.current,
        updatedAt: Date.now(),
      });
    },
    []
  );

  // Pure rule validation (never checks hidden solution)
  const validation = useMemo(
    () => validateBoard(puzzle.size, puzzle.regions, board),
    [puzzle.size, puzzle.regions, board]
  );

  // Instant conflict highlighting (pure rules only, zero delay)
  const showConflicts = validation.hasConflict;

  // Instant Auto-Win when N Queens placed with zero rule conflicts
  useEffect(() => {
    if (validation.isSolved && !isWonRef.current) {
      isWonRef.current = true;
      setIsWon(true);
      setWinModalOpen(true);
      playWinChime(soundRef.current);

      const finalTime = Math.max(1000, elapsedRef.current);
      persistNow({ isWon: true, elapsedMs: finalTime });
      onWinRef.current({
        puzzleId: puzzleRef.current.id,
        mode: puzzleRef.current.difficulty,
        timeMs: finalTime,
        hintsUsed: hintsRef.current,
        completedAt: new Date().toISOString(),
      });
    }
  }, [validation.isSolved, persistNow]);

  // Live timer (runs quietly even when hidden; pauses cleanly if tab/app is backgrounded)
  useEffect(() => {
    if (isWon) return;
    let lastTick = performance.now();

    const interval = window.setInterval(() => {
      if (document.visibilityState !== 'visible') {
        lastTick = performance.now();
        return;
      }
      const now = performance.now();
      const delta = Math.min(2000, Math.max(0, now - lastTick));
      lastTick = now;
      setElapsedMs((prev) => {
        const next = prev + delta;
        elapsedRef.current = next;
        persistNow({ elapsedMs: next });
        return next;
      });
    }, 500);

    const handleVisibilityOrHide = () => {
      if (document.visibilityState === 'hidden') {
        persistNow();
      } else {
        lastTick = performance.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityOrHide);
    window.addEventListener('pagehide', handleVisibilityOrHide);

    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityOrHide);
      window.removeEventListener('pagehide', handleVisibilityOrHide);
      persistNow();
    };
  }, [isWon, puzzle.id, persistNow]);

  // Drag-to-X & Zero-Delay Tap Cycle state machine
  const gestureRef = useRef<{
    active: boolean;
    pointerId: number | null;
    startIdx: number;
    lastIdx: number;
    dragMode: DragMode;
    hasDragged: boolean;
    modifiedDuringDrag: boolean;
    preDragBoard: CellState[] | null;
  }>({
    active: false,
    pointerId: null,
    startIdx: -1,
    lastIdx: -1,
    dragMode: 'none',
    hasDragged: false,
    modifiedDuringDrag: false,
    preDragBoard: null,
  });

  const applyDragToIndex = useCallback(
    (working: CellState[], idx: number, mode: DragMode): boolean => {
      if (idx < 0 || idx >= working.length) return false;
      const cur = working[idx];
      // Always skip cells containing a Queen during drag-to-X
      if (cur === CELL_QUEEN) return false;
      if (mode === 'paint' && cur === CELL_EMPTY) {
        working[idx] = CELL_X;
        return true;
      }
      if (mode === 'erase' && cur === CELL_X) {
        working[idx] = CELL_EMPTY;
        return true;
      }
      return false;
    },
    []
  );

  const handleCellPointerDown = useCallback((idx: number, pointerId: number) => {
    if (isWonRef.current) return;
    const cur = boardRef.current[idx];
    const dragMode: DragMode =
      cur === CELL_EMPTY ? 'paint' : cur === CELL_X ? 'erase' : 'none';

    gestureRef.current = {
      active: true,
      pointerId,
      startIdx: idx,
      lastIdx: idx,
      dragMode,
      hasDragged: false,
      modifiedDuringDrag: false,
      preDragBoard: boardRef.current.slice(),
    };
  }, []);

  const handleBoardPointerMove = useCallback(
    (idx: number) => {
      const g = gestureRef.current;
      if (!g.active || isWonRef.current) return;
      if (idx < 0 || idx === g.lastIdx) return;

      const size = puzzleRef.current.size;
      const prevIdx = g.lastIdx;
      g.lastIdx = idx;

      if (g.dragMode === 'none') {
        g.hasDragged = true;
        return;
      }

      const working = boardRef.current.slice();
      let changed = false;

      if (!g.hasDragged) {
        g.hasDragged = true;
        // Apply drag mode to the starting cell first
        if (applyDragToIndex(working, g.startIdx, g.dragMode)) {
          changed = true;
        }
      }

      // Bresenham-like line interpolation between prevIdx and idx so fast iOS swipes never skip cells
      const r0 = Math.floor(prevIdx / size);
      const c0 = prevIdx % size;
      const r1 = Math.floor(idx / size);
      const c1 = idx % size;
      const steps = Math.max(Math.abs(r1 - r0), Math.abs(c1 - c0), 1);
      for (let s = 1; s <= steps; s++) {
        const rr = Math.round(r0 + ((r1 - r0) * s) / steps);
        const cc = Math.round(c0 + ((c1 - c0) * s) / steps);
        if (applyDragToIndex(working, rr * size + cc, g.dragMode)) {
          changed = true;
        }
      }

      if (changed) {
        g.modifiedDuringDrag = true;
        boardRef.current = working;
        setBoard(working);
        if (g.dragMode === 'paint') playTapX(soundRef.current);
        else playErase(soundRef.current);
        persistNow({ board: working });
      }
    },
    [applyDragToIndex, persistNow]
  );

  const handleBoardPointerUp = useCallback(() => {
    const g = gestureRef.current;
    if (!g.active) return;
    g.active = false;

    if (isWonRef.current) return;

    if (!g.hasDragged) {
      // Zero-delay single tap cycle: Empty -> X -> Queen -> Empty
      const prevBoard = boardRef.current;
      const idx = g.startIdx;
      if (idx >= 0 && idx < prevBoard.length) {
        const nextBoard = prevBoard.slice();
        const cur = nextBoard[idx];
        const nextVal: CellState =
          cur === CELL_EMPTY ? CELL_X : cur === CELL_X ? CELL_QUEEN : CELL_EMPTY;
        nextBoard[idx] = nextVal;

        const nextHistory = [...historyRef.current, prevBoard];
        historyRef.current = nextHistory;
        boardRef.current = nextBoard;
        setHistory(nextHistory);
        setBoard(nextBoard);
        setHintCellIdx(null);
        setHintNotice(null);

        if (nextVal === CELL_X) playTapX(soundRef.current);
        else if (nextVal === CELL_QUEEN) playPlaceQueen(soundRef.current);
        else playErase(soundRef.current);

        persistNow({ board: nextBoard, history: nextHistory });
      }
    } else if (g.modifiedDuringDrag && g.preDragBoard) {
      // Commit entire drag-to-X swipe as ONE single Undo step
      const nextHistory = [...historyRef.current, g.preDragBoard];
      historyRef.current = nextHistory;
      setHistory(nextHistory);
      persistNow({ history: nextHistory });
    }
  }, [persistNow]);

  const undo = useCallback(() => {
    if (isWonRef.current) return;
    const hist = historyRef.current;
    if (hist.length === 0) return;
    const previous = hist[hist.length - 1];
    const nextHistory = hist.slice(0, -1);
    historyRef.current = nextHistory;
    boardRef.current = previous;
    setHistory(nextHistory);
    setBoard(previous);
    setHintCellIdx(null);
    setHintNotice(null);
    playErase(soundRef.current);
    persistNow({ board: previous, history: nextHistory });
  }, [persistNow]);

  const clearBoard = useCallback(() => {
    if (isWonRef.current) return;
    const cur = boardRef.current;
    if (cur.every((c) => c === CELL_EMPTY)) return;

    const empty = new Array<CellState>(cur.length).fill(CELL_EMPTY);
    // Push current board onto Undo stack so accidental Clear can be undone immediately
    const nextHistory = [...historyRef.current, cur];
    historyRef.current = nextHistory;
    boardRef.current = empty;
    setHistory(nextHistory);
    setBoard(empty);
    setHintCellIdx(null);
    setHintNotice(null);
    playErase(soundRef.current);
    persistNow({ board: empty, history: nextHistory });
  }, [persistNow]);

  const restartPuzzle = useCallback(() => {
    const empty = new Array<CellState>(puzzleRef.current.size * puzzleRef.current.size).fill(
      CELL_EMPTY
    );
    boardRef.current = empty;
    historyRef.current = [];
    elapsedRef.current = 0;
    hintsRef.current = 0;
    isWonRef.current = false;
    setBoard(empty);
    setHistory([]);
    setElapsedMs(0);
    setHintsUsed(0);
    setIsWon(false);
    setHintCellIdx(null);
    setHintNotice(null);
    setWinModalOpen(false);
    persistNow({
      board: empty,
      history: [],
      elapsedMs: 0,
      hintsUsed: 0,
      isWon: false,
    });
  }, [persistNow]);

  const hintTimerRef = useRef<number | null>(null);
  const lastHintIdxRef = useRef<number | null>(null);

  const triggerHintHighlight = useCallback((idx: number | null, message: string | null) => {
    setHintCellIdx(idx);
    setHintNotice(message);
    if (hintTimerRef.current !== null) window.clearTimeout(hintTimerRef.current);
    hintTimerRef.current = window.setTimeout(() => {
      setHintCellIdx(null);
      setHintNotice(null);
      hintTimerRef.current = null;
    }, 3500);
  }, []);

  /**
   * Thinking-First Hint:
   * Never reveals or places a correct Queen. Instead, highlights a wrong placement
   * currently on the board (prioritizing misplaced Queens, then misplaced X marks).
   */
  const useHint = useCallback(() => {
    if (isWonRef.current) return;
    const p = puzzleRef.current;
    const cur = boardRef.current;
    const size = p.size;

    if (cur.every((cell) => cell === CELL_EMPTY)) {
      triggerHintHighlight(null, 'Place some marks first to check for mistakes');
      return;
    }

    // 1. Prioritize wrongly placed Queens (board has Queen where solution does not)
    const wrongQueens: number[] = [];
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        const idx = r * size + c;
        if (cur[idx] === CELL_QUEEN && p.solution[r] !== c) {
          wrongQueens.push(idx);
        }
      }
    }

    if (wrongQueens.length > 0) {
      const prevIdx = lastHintIdxRef.current;
      const prevPos = prevIdx !== null ? wrongQueens.indexOf(prevIdx) : -1;
      const pickIdx = wrongQueens[(prevPos + 1) % wrongQueens.length];
      lastHintIdxRef.current = pickIdx;

      const nextHints = hintsRef.current + 1;
      hintsRef.current = nextHints;
      setHintsUsed(nextHints);
      playErase(soundRef.current);
      triggerHintHighlight(pickIdx, 'This queen is in the wrong spot');
      persistNow({ hintsUsed: nextHints });
      return;
    }

    // 2. Otherwise check for wrongly placed X marks (crossed out a needed spot)
    const wrongXs: number[] = [];
    for (let r = 0; r < size; r++) {
      const idx = r * size + p.solution[r];
      if (cur[idx] === CELL_X) {
        wrongXs.push(idx);
      }
    }

    if (wrongXs.length > 0) {
      const prevIdx = lastHintIdxRef.current;
      const prevPos = prevIdx !== null ? wrongXs.indexOf(prevIdx) : -1;
      const pickIdx = wrongXs[(prevPos + 1) % wrongXs.length];
      lastHintIdxRef.current = pickIdx;

      const nextHints = hintsRef.current + 1;
      hintsRef.current = nextHints;
      setHintsUsed(nextHints);
      playErase(soundRef.current);
      triggerHintHighlight(pickIdx, 'This X is in the wrong spot');
      persistNow({ hintsUsed: nextHints });
      return;
    }

    // 3. Every mark currently on the board is consistent with the solution
    lastHintIdxRef.current = null;
    triggerHintHighlight(null, 'No wrong placements so far');
  }, [persistNow, triggerHintHighlight]);

  return {
    board,
    history,
    canUndo: history.length > 0 && !isWon,
    canClear: board.some((c) => c !== CELL_EMPTY) && !isWon,
    elapsedMs,
    hintsUsed,
    isWon,
    winModalOpen,
    setWinModalOpen,
    validation,
    showConflicts,
    hintCellIdx,
    hintNotice,
    handleCellPointerDown,
    handleBoardPointerMove,
    handleBoardPointerUp,
    undo,
    clearBoard,
    useHint,
    restartPuzzle,
  };
}
