import type { Difficulty, Puzzle } from './types';
import { generatePuzzleForDifficulty } from './puzzleWorker';

const QUEUE_STORAGE_KEY = 'queens_endless_queue_v1';
const BUFFER_TARGET = 3;
const DIFFICULTIES: Difficulty[] = ['easy', 'medium', 'hard'];

type QueueMap = Record<Difficulty, Puzzle[]>;

let memoryQueue: QueueMap | null = null;
let worker: Worker | null = null;
let nextReqId = 1;
const inFlight: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 };

function loadQueue(): QueueMap {
  if (memoryQueue) return memoryQueue;
  try {
    const raw = localStorage.getItem(QUEUE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<QueueMap>;
      memoryQueue = {
        easy: Array.isArray(parsed.easy) ? parsed.easy : [],
        medium: Array.isArray(parsed.medium) ? parsed.medium : [],
        hard: Array.isArray(parsed.hard) ? parsed.hard : [],
      };
      return memoryQueue;
    }
  } catch {
    // ignore storage errors
  }
  memoryQueue = { easy: [], medium: [], hard: [] };
  return memoryQueue;
}

function saveQueue(queue: QueueMap): void {
  try {
    localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(queue));
  } catch {
    // ignore quota errors
  }
}

function getWorker(): Worker | null {
  if (typeof window === 'undefined' || typeof Worker === 'undefined') return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL('./puzzleWorker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (
      event: MessageEvent<{ id: number; difficulty: Difficulty; puzzle: Puzzle }>
    ) => {
      const { difficulty, puzzle } = event.data;
      inFlight[difficulty] = Math.max(0, inFlight[difficulty] - 1);
      const q = loadQueue();
      if (q[difficulty].length < BUFFER_TARGET) {
        q[difficulty].push(puzzle);
        saveQueue(q);
      }
      // Continue topping up if still under buffer
      topUpDifficulty(difficulty);
    };
    worker.onerror = () => {
      worker = null;
      inFlight.easy = 0;
      inFlight.medium = 0;
      inFlight.hard = 0;
    };
    return worker;
  } catch {
    return null;
  }
}

function topUpDifficulty(difficulty: Difficulty): void {
  const q = loadQueue();
  const needed = BUFFER_TARGET - q[difficulty].length - inFlight[difficulty];
  if (needed <= 0) return;

  const w = getWorker();
  if (w) {
    for (let i = 0; i < needed; i++) {
      inFlight[difficulty]++;
      const seed = (Date.now() ^ Math.floor(Math.random() * 0xffffffff) ^ (nextReqId * 2654435761)) >>> 0;
      w.postMessage({ id: nextReqId++, difficulty, seed });
    }
  } else {
    // Idle callback fallback if Workers aren't available
    window.setTimeout(() => {
      const cur = loadQueue();
      if (cur[difficulty].length < BUFFER_TARGET) {
        cur[difficulty].push(generatePuzzleForDifficulty(difficulty));
        saveQueue(cur);
      }
    }, 20);
  }
}

/**
 * Starts background pre-generation so Easy, Medium, and Hard always have
 * verified logic-graded puzzles ready for zero-latency launch.
 */
export function warmPuzzleQueues(): void {
  for (const diff of DIFFICULTIES) {
    topUpDifficulty(diff);
  }
}

/**
 * Instantly returns the next verified puzzle for the given difficulty,
 * popping from the pre-generated buffer and refilling in the background.
 */
export function takeNextPuzzle(difficulty: Difficulty, levelNumber: number): Puzzle {
  const q = loadQueue();
  const next = q[difficulty].shift();
  saveQueue(q);
  topUpDifficulty(difficulty);

  if (next) {
    return {
      ...next,
      number: levelNumber,
    };
  }

  // Synchronous fallback if buffer was empty on very first instant click
  const fresh = generatePuzzleForDifficulty(difficulty);
  return {
    ...fresh,
    number: levelNumber,
  };
}
