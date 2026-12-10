import { createSeededRng, generateEndlessPuzzle, generateGradedPuzzle } from './generator';
import { DIFFICULTY_META } from './difficulty';
import type { Difficulty, Puzzle } from './types';

interface WorkerRequest {
  id: number;
  difficulty: Difficulty;
  seed: number;
}

interface WorkerResponse {
  id: number;
  difficulty: Difficulty;
  puzzle: Puzzle;
}

export function generatePuzzleForDifficulty(difficulty: Difficulty, seed?: number): Puzzle {
  const meta = DIFFICULTY_META[difficulty];
  const effectiveSeed =
    seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
  const rng = createSeededRng(effectiveSeed);

  const size =
    meta.sizes.length === 1
      ? meta.sizes[0]
      : rng() < 0.55
        ? meta.sizes[0]
        : meta.sizes[1];

  const uniqueTag = `${Date.now().toString(36)}-${(effectiveSeed >>> 0).toString(36).slice(0, 5)}`;
  const puzzleId = `${difficulty}-${uniqueTag}`;

  // Try strict human-logic graded generation first (usually 8–40ms)
  const graded = generateGradedPuzzle(
    size,
    meta.targetTier,
    difficulty,
    puzzleId,
    1,
    rng,
    difficulty === 'hard' ? 1200 : 800
  );

  if (graded) {
    return graded;
  }

  // Fast guaranteed unique-solution fallback so taps never stall
  const fallback = generateEndlessPuzzle(size, effectiveSeed);
  return {
    ...fallback,
    id: puzzleId,
    difficulty,
    logicTier: meta.targetTier,
  };
}

// Web Worker message handler (runs only when executed as a dedicated worker)
if (typeof self !== 'undefined' && typeof window === 'undefined') {
  self.onmessage = (event: MessageEvent<WorkerRequest>) => {
    const { id, difficulty, seed } = event.data;
    const puzzle = generatePuzzleForDifficulty(difficulty, seed);
    const response: WorkerResponse = { id, difficulty, puzzle };
    self.postMessage(response);
  };
}
