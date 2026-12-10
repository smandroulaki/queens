import { countSolutions, gradePuzzle } from './solver';
import type { Difficulty, Puzzle } from './types';

export type Rng = () => number;

export function createSeededRng(seed: number): Rng {
  let a = seed >>> 0;
  return function mulberry32() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleInPlace<T>(arr: T[], rng: Rng): void {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
}

/**
 * Generates a random valid N-Queens placement where no two Queens share a row,
 * column, or touch orthogonally/diagonally.
 */
export function generateNoTouchSolution(size: number, rng: Rng): number[] {
  const sol = new Array<number>(size).fill(-1);
  const used = new Uint8Array(size);
  const cols = Array.from({ length: size }, (_, i) => i);

  function place(row: number): boolean {
    if (row === size) return true;
    const order = cols.slice();
    shuffleInPlace(order, rng);
    const prevCol = row > 0 ? sol[row - 1] : -99;
    for (let i = 0; i < order.length; i++) {
      const c = order[i];
      if (used[c]) continue;
      if (Math.abs(c - prevCol) <= 1) continue;
      sol[row] = c;
      used[c] = 1;
      if (place(row + 1)) return true;
      used[c] = 0;
      sol[row] = -1;
    }
    return false;
  }

  place(0);
  return sol;
}

type GrowthStyle = 'balanced' | 'organic' | 'corridor' | 'skewed' | 'easy-cascade' | 'bars';

const DIRS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
] as const;

/**
 * Partitions an N×N grid into N contiguous regions, each seeded at (r, solution[r]).
 */
export function generateRegions(
  size: number,
  solution: number[],
  rng: Rng,
  style: GrowthStyle,
  minRegionSize = 1
): number[][] {
  const grid: number[][] = Array.from({ length: size }, () => new Array<number>(size).fill(-1));
  const regionSizes = new Int16Array(size);

  // Shuffle color IDs so colors aren't correlated with row index
  const colorOrder = Array.from({ length: size }, (_, i) => i);
  shuffleInPlace(colorOrder, rng);

  // Frontier cells per region: store candidate unassigned neighbors
  const frontiers: Array<Array<[number, number]>> = Array.from({ length: size }, () => []);
  const regionWeights = new Float64Array(size);
  const maxRegionSize = new Int16Array(size).fill(size * size);
  // Optional directional axis preference per region: 0 = none, 1 = horizontal bar, 2 = vertical bar
  const axisPref = new Int8Array(size);

  if (style === 'easy-cascade') {
    // Freeze 1 or 2 regions at size 1 (and 1 at size 2) so Tier 1 naked-single cascades begin cleanly
    const frozenSingles = rng() < 0.65 ? 1 : 2;
    const regOrder = Array.from({ length: size }, (_, i) => i);
    shuffleInPlace(regOrder, rng);
    for (let i = 0; i < frozenSingles; i++) {
      maxRegionSize[regOrder[i]] = 1;
    }
    maxRegionSize[regOrder[frozenSingles]] = 2;
  } else if (style === 'bars') {
    // Give 3-5 regions compact bar/domino caps & horizontal/vertical axis preferences
    // so pointing rows/columns (Tier 2) and subset pairs (Tier 3) arise organically
    const regOrder = Array.from({ length: size }, (_, i) => i);
    shuffleInPlace(regOrder, rng);
    const barCount = Math.min(size - 2, 3 + Math.floor(rng() * 3));
    for (let i = 0; i < barCount; i++) {
      const reg = regOrder[i];
      axisPref[reg] = rng() < 0.5 ? 1 : 2;
      maxRegionSize[reg] = 2 + Math.floor(rng() * 3); // 2 to 4 cells
    }
  }

  for (let i = 0; i < size; i++) {
    if (style === 'skewed') {
      regionWeights[i] = 0.25 + Math.pow(rng(), 2) * 3.0;
    } else if (style === 'corridor' || style === 'bars') {
      regionWeights[i] = 0.7 + rng() * 0.8;
    } else {
      regionWeights[i] = 0.85 + rng() * 0.4;
    }
  }

  let assigned = 0;
  const total = size * size;
  const seedPos: Array<[number, number]> = Array.from({ length: size }, () => [0, 0]);

  function claimCell(r: number, c: number, reg: number): void {
    grid[r][c] = reg;
    regionSizes[reg]++;
    assigned++;
    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr >= 0 && nr < size && nc >= 0 && nc < size && grid[nr][nc] === -1) {
        frontiers[reg].push([nr, nc]);
      }
    }
  }

  for (let r = 0; r < size; r++) {
    const reg = colorOrder[r];
    seedPos[reg] = [r, solution[r]];
    claimCell(r, solution[r], reg);
  }

  while (assigned < total) {
    // Clean stale frontier entries & find regions that still have valid neighbors
    const active: number[] = [];
    const fallbackActive: number[] = [];
    for (let reg = 0; reg < size; reg++) {
      const f = frontiers[reg];
      let write = 0;
      for (let i = 0; i < f.length; i++) {
        const [r, c] = f[i];
        if (grid[r][c] === -1) {
          f[write++] = f[i];
        }
      }
      f.length = write;
      if (write > 0) {
        fallbackActive.push(reg);
        if (regionSizes[reg] < maxRegionSize[reg]) {
          active.push(reg);
        }
      }
    }

    const pool = active.length > 0 ? active : fallbackActive;
    if (pool.length === 0) break;

    // Prioritize regions below minRegionSize first
    let chosenReg = -1;
    const undersized = pool.filter((reg) => regionSizes[reg] < minRegionSize);
    if (undersized.length > 0) {
      chosenReg = undersized[Math.floor(rng() * undersized.length)];
    } else if (style === 'balanced' || style === 'easy-cascade') {
      let totalW = 0;
      const weights = pool.map((reg) => {
        const w = regionWeights[reg] / (regionSizes[reg] * regionSizes[reg]);
        totalW += w;
        return w;
      });
      let pick = rng() * totalW;
      chosenReg = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) {
        pick -= weights[i];
        if (pick <= 0) {
          chosenReg = pool[i];
          break;
        }
      }
    } else {
      let totalW = 0;
      const weights = pool.map((reg) => {
        const w = regionWeights[reg] / Math.sqrt(regionSizes[reg]);
        totalW += w;
        return w;
      });
      let pick = rng() * totalW;
      chosenReg = pool[pool.length - 1];
      for (let i = 0; i < pool.length; i++) {
        pick -= weights[i];
        if (pick <= 0) {
          chosenReg = pool[i];
          break;
        }
      }
    }

    const f = frontiers[chosenReg];
    let chosenCell: [number, number];
    const pref = axisPref[chosenReg];
    if (pref !== 0) {
      const [sr, sc] = seedPos[chosenReg];
      const aligned = f.filter(([r, c]) => (pref === 1 ? r === sr : c === sc));
      if (aligned.length > 0) {
        chosenCell = aligned[Math.floor(rng() * aligned.length)];
      } else {
        chosenCell = f[Math.floor(rng() * f.length)];
      }
    } else if (style === 'corridor') {
      const tailStart = Math.max(0, f.length - 2);
      chosenCell = f[tailStart + Math.floor(rng() * (f.length - tailStart))];
    } else {
      chosenCell = f[Math.floor(rng() * f.length)];
    }
    claimCell(chosenCell[0], chosenCell[1], chosenReg);
  }

  return grid;
}

function isRegionConnected(
  size: number,
  regions: number[][],
  reg: number,
  skipR: number,
  skipC: number
): boolean {
  let startR = -1;
  let startC = -1;
  let total = 0;
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      if (regions[r][c] === reg && !(r === skipR && c === skipC)) {
        total++;
        if (startR === -1) {
          startR = r;
          startC = c;
        }
      }
    }
  }
  if (total <= 1) return total === 1;
  const visited = new Uint8Array(size * size);
  const qR = new Int8Array(size * size);
  const qC = new Int8Array(size * size);
  let head = 0;
  let tail = 0;
  qR[tail] = startR;
  qC[tail] = startC;
  tail++;
  visited[startR * size + startC] = 1;

  while (head < tail) {
    const r = qR[head];
    const c = qC[head];
    head++;
    for (let d = 0; d < 4; d++) {
      const nr = r + DIRS[d][0];
      const nc = c + DIRS[d][1];
      if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
      if (nr === skipR && nc === skipC) continue;
      const idx = nr * size + nc;
      if (!visited[idx] && regions[nr][nc] === reg) {
        visited[idx] = 1;
        qR[tail] = nr;
        qC[tail] = nc;
        tail++;
      }
    }
  }
  return tail === total;
}

/**
 * Finds one solution different from `forbiddenSol`, or returns null if `forbiddenSol` is unique.
 */
function findCompetingSolution(
  size: number,
  regions: number[][],
  forbiddenSol: number[]
): number[] | null {
  const regionCells: Array<Array<[number, number]>> = Array.from({ length: size }, () => []);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      regionCells[regions[r][c]].push([r, c]);
    }
  }

  const placedColByRow = new Int8Array(size).fill(-1);
  let usedRowMask = 0;
  let usedColMask = 0;
  let usedRegMask = 0;
  let found: number[] | null = null;

  function isCellAvailable(r: number, c: number): boolean {
    if ((usedRowMask & (1 << r)) !== 0) return false;
    if ((usedColMask & (1 << c)) !== 0) return false;
    if (r > 0) {
      const prevC = placedColByRow[r - 1];
      if (prevC !== -1 && Math.abs(prevC - c) <= 1) return false;
    }
    if (r + 1 < size) {
      const nextC = placedColByRow[r + 1];
      if (nextC !== -1 && Math.abs(nextC - c) <= 1) return false;
    }
    return true;
  }

  function backtrack(placed: number): void {
    if (found) return;
    if (placed === size) {
      let differs = false;
      for (let r = 0; r < size; r++) {
        if (placedColByRow[r] !== forbiddenSol[r]) {
          differs = true;
          break;
        }
      }
      if (differs) {
        found = Array.from(placedColByRow);
      }
      return;
    }

    let bestReg = -1;
    let bestCount = 999;
    for (let reg = 0; reg < size; reg++) {
      if ((usedRegMask & (1 << reg)) !== 0) continue;
      let avail = 0;
      const cells = regionCells[reg];
      for (let i = 0; i < cells.length; i++) {
        if (isCellAvailable(cells[i][0], cells[i][1])) {
          avail++;
          if (avail >= bestCount) break;
        }
      }
      if (avail === 0) return;
      if (avail < bestCount) {
        bestCount = avail;
        bestReg = reg;
        if (bestCount === 1) break;
      }
    }

    const cells = regionCells[bestReg];
    usedRegMask |= 1 << bestReg;
    for (let i = 0; i < cells.length; i++) {
      const [r, c] = cells[i];
      if (!isCellAvailable(r, c)) continue;
      usedRowMask |= 1 << r;
      usedColMask |= 1 << c;
      placedColByRow[r] = c;
      backtrack(placed + 1);
      placedColByRow[r] = -1;
      usedRowMask &= ~(1 << r);
      usedColMask &= ~(1 << c);
      if (found) break;
    }
    usedRegMask &= ~(1 << bestReg);
  }

  backtrack(0);
  return found;
}

/**
 * Eliminates competing solutions by shifting border cells used by alternate solutions
 * into adjacent regions while preserving contiguity, minimum region size, and `solution`.
 */
function repairToUnique(
  size: number,
  regions: number[][],
  solution: number[],
  rng: Rng,
  minRegionSize: number,
  maxSteps = 40
): boolean {
  const regSizes = new Int16Array(size);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) regSizes[regions[r][c]]++;
  }

  for (let step = 0; step < maxSteps; step++) {
    const alt = findCompetingSolution(size, regions, solution);
    if (!alt) return true;

    // Collect candidate border cells from `alt` that are NOT in `solution`
    const candidates: Array<{ r: number; c: number; fromReg: number; toReg: number }> = [];
    for (let r = 0; r < size; r++) {
      const c = alt[r];
      if (c === solution[r]) continue;
      const fromReg = regions[r][c];
      if (regSizes[fromReg] <= minRegionSize) continue;
      // Check adjacent regions
      const neighborRegs: number[] = [];
      for (let d = 0; d < 4; d++) {
        const nr = r + DIRS[d][0];
        const nc = c + DIRS[d][1];
        if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
        const nReg = regions[nr][nc];
        if (nReg !== fromReg && !neighborRegs.includes(nReg)) {
          neighborRegs.push(nReg);
        }
      }
      if (neighborRegs.length === 0) continue;
      if (!isRegionConnected(size, regions, fromReg, r, c)) continue;
      for (const toReg of neighborRegs) {
        candidates.push({ r, c, fromReg, toReg });
      }
    }

    if (candidates.length === 0) return false;
    const pick = candidates[Math.floor(rng() * candidates.length)];
    regions[pick.r][pick.c] = pick.toReg;
    regSizes[pick.fromReg]--;
    regSizes[pick.toReg]++;
  }

  return countSolutions(size, regions, 2) === 1;
}

/**
 * Generates a unique, human-deduction-verified puzzle targeting a specific tier.
 * Used by scripts/generate-packs.ts to build curated Easy/Medium/Hard packs.
 */
export function generateGradedPuzzle(
  size: number,
  targetTier: 1 | 2 | 3,
  difficulty: Difficulty,
  id: string,
  number: number,
  rng: Rng,
  maxAttempts = 12000
): Puzzle | null {
  const styles: GrowthStyle[] =
    targetTier === 1
      ? ['easy-cascade']
      : targetTier === 2
        ? ['bars', 'corridor', 'organic', 'skewed']
        : ['organic', 'corridor', 'balanced', 'bars', 'skewed'];

  const minRegionSize = targetTier === 1 ? 1 : 2;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const solution = generateNoTouchSolution(size, rng);
    const style = styles[attempt % styles.length];
    const regions = generateRegions(size, solution, rng, style, minRegionSize);

    // Check minimum region size before repair
    if (minRegionSize > 1) {
      const counts = new Int16Array(size);
      for (let r = 0; r < size; r++) {
        for (let c = 0; c < size; c++) counts[regions[r][c]]++;
      }
      let tooSmall = false;
      for (let i = 0; i < size; i++) {
        if (counts[i] < minRegionSize) {
          tooSmall = true;
          break;
        }
      }
      if (tooSmall) continue;
    }

    // Converge to exact unique solution via boundary repair for medium/hard
    if (targetTier >= 2) {
      if (!repairToUnique(size, regions, solution, rng, minRegionSize, 36)) continue;
    } else if (countSolutions(size, regions, 2) !== 1) {
      continue;
    }

    // Double-check exact uniqueness
    if (countSolutions(size, regions, 2) !== 1) continue;

    // Human-style logical deduction grading (no guessing)
    const grade = gradePuzzle(size, regions);
    if (!grade.solvable || grade.maxTierUsed !== targetTier) continue;

    return {
      id,
      number,
      size,
      regions,
      solution,
      difficulty,
      logicTier: grade.maxTierUsed,
    };
  }

  return null;
}

/**
 * Fast on-device Endless Random puzzle generator (<50ms in browser).
 * Supports grid sizes 6×6 through 10×10 with verified unique solutions.
 */
export function generateEndlessPuzzle(size: number, seed?: number): Puzzle {
  const clampedSize = Math.max(6, Math.min(10, Math.round(size)));
  const effectiveSeed =
    seed ?? ((Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0);
  const rng = createSeededRng(effectiveSeed);
  const styles: GrowthStyle[] = ['organic', 'corridor', 'bars', 'balanced'];
  const minRegionSize = clampedSize >= 7 ? 2 : 1;

  for (let attempt = 0; attempt < 200; attempt++) {
    const solution = generateNoTouchSolution(clampedSize, rng);
    const style = styles[attempt % styles.length];
    const reqMin = attempt < 120 ? minRegionSize : 1;
    const regions = generateRegions(clampedSize, solution, rng, style, reqMin);

    if (repairToUnique(clampedSize, regions, solution, rng, reqMin, 32)) {
      if (countSolutions(clampedSize, regions, 2) === 1) {
        const tag = effectiveSeed.toString(36).slice(0, 6);
        return {
          id: `endless-${clampedSize}-${tag}-${attempt}`,
          size: clampedSize,
          regions,
          solution,
          difficulty: 'endless',
        };
      }
    }
  }

  // Ultra-fast guaranteed fallback
  while (true) {
    const solution = generateNoTouchSolution(clampedSize, rng);
    const regions = generateRegions(clampedSize, solution, rng, 'skewed', 1);
    if (repairToUnique(clampedSize, regions, solution, rng, 1, 50)) {
      if (countSolutions(clampedSize, regions, 2) === 1) {
        const tag = effectiveSeed.toString(36).slice(0, 6);
        return {
          id: `endless-${clampedSize}-${tag}`,
          size: clampedSize,
          regions,
          solution,
          difficulty: 'endless',
        };
      }
    }
  }
}
