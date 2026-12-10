export interface GradeResult {
  solvable: boolean;
  maxTierUsed: 1 | 2 | 3;
  steps: number;
  solution: number[] | null;
}

/**
 * Exact MRV backtracking solver to count solutions up to `limit` (default 2).
 * Exploits the invariant that Queens cannot share rows, so 8-neighbor touching
 * only occurs between rows r-1 and r+1 with |c1 - c2| <= 1.
 */
export function countSolutions(
  size: number,
  regions: number[][],
  limit = 2,
  outSolution?: number[]
): number {
  // Group cells by region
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
  let count = 0;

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
    if (count >= limit) return;
    if (placed === size) {
      count++;
      if (outSolution && count === 1) {
        for (let r = 0; r < size; r++) {
          outSolution[r] = placedColByRow[r];
        }
      }
      return;
    }

    // MRV: pick unplaced region with fewest currently available cells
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
      if (avail === 0) return; // Dead end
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
      if (count >= limit) break;
    }
    usedRegMask &= ~(1 << bestReg);
  }

  backtrack(0);
  return count;
}

interface LogicState {
  size: number;
  regions: number[][];
  regionCells: Array<Array<[number, number]>>;
  /** Flat boolean array (1 = candidate still open, 0 = eliminated) */
  open: Uint8Array;
  /** placed[r] = col or -1 */
  placedRow: Int8Array;
  rowDone: Uint8Array;
  colDone: Uint8Array;
  regDone: Uint8Array;
  placedCount: number;
}

function createLogicState(size: number, regions: number[][]): LogicState {
  const regionCells: Array<Array<[number, number]>> = Array.from({ length: size }, () => []);
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      regionCells[regions[r][c]].push([r, c]);
    }
  }
  return {
    size,
    regions,
    regionCells,
    open: new Uint8Array(size * size).fill(1),
    placedRow: new Int8Array(size).fill(-1),
    rowDone: new Uint8Array(size),
    colDone: new Uint8Array(size),
    regDone: new Uint8Array(size),
    placedCount: 0,
  };
}

function cloneLogicState(s: LogicState): LogicState {
  return {
    size: s.size,
    regions: s.regions,
    regionCells: s.regionCells,
    open: new Uint8Array(s.open),
    placedRow: new Int8Array(s.placedRow),
    rowDone: new Uint8Array(s.rowDone),
    colDone: new Uint8Array(s.colDone),
    regDone: new Uint8Array(s.regDone),
    placedCount: s.placedCount,
  };
}

function placeQueenInState(s: LogicState, r: number, c: number): boolean {
  const { size, regions, open } = s;
  const idx = r * size + c;
  if (open[idx] === 0) return false;
  const reg = regions[r][c];
  if (s.rowDone[r] || s.colDone[c] || s.regDone[reg]) return false;

  s.placedRow[r] = c;
  s.rowDone[r] = 1;
  s.colDone[c] = 1;
  s.regDone[reg] = 1;
  s.placedCount++;

  // Eliminate row, col, region, and 8 neighbors
  for (let cc = 0; cc < size; cc++) open[r * size + cc] = 0;
  for (let rr = 0; rr < size; rr++) open[rr * size + c] = 0;
  for (const [rr, cc] of s.regionCells[reg]) open[rr * size + cc] = 0;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const nr = r + dr;
      const nc = c + dc;
      if (nr >= 0 && nr < size && nc >= 0 && nc < size) {
        open[nr * size + nc] = 0;
      }
    }
  }
  return true;
}

function hasContradiction(s: LogicState): boolean {
  const { size, open } = s;
  for (let r = 0; r < size; r++) {
    if (s.rowDone[r]) continue;
    let found = false;
    for (let c = 0; c < size; c++) {
      if (open[r * size + c]) {
        found = true;
        break;
      }
    }
    if (!found) return true;
  }
  for (let c = 0; c < size; c++) {
    if (s.colDone[c]) continue;
    let found = false;
    for (let r = 0; r < size; r++) {
      if (open[r * size + c]) {
        found = true;
        break;
      }
    }
    if (!found) return true;
  }
  for (let reg = 0; reg < size; reg++) {
    if (s.regDone[reg]) continue;
    let found = false;
    for (const [r, c] of s.regionCells[reg]) {
      if (open[r * size + c]) {
        found = true;
        break;
      }
    }
    if (!found) return true;
  }
  return false;
}

/**
 * Tier 1: Naked singles in rows, columns, and regions.
 */
function applyTier1Step(s: LogicState): boolean {
  const { size, open } = s;

  // Naked single in region
  for (let reg = 0; reg < size; reg++) {
    if (s.regDone[reg]) continue;
    let count = 0;
    let lastR = -1;
    let lastC = -1;
    for (const [r, c] of s.regionCells[reg]) {
      if (open[r * size + c]) {
        count++;
        lastR = r;
        lastC = c;
        if (count > 1) break;
      }
    }
    if (count === 1) {
      return placeQueenInState(s, lastR, lastC);
    }
  }

  // Naked single in row
  for (let r = 0; r < size; r++) {
    if (s.rowDone[r]) continue;
    let count = 0;
    let lastC = -1;
    for (let c = 0; c < size; c++) {
      if (open[r * size + c]) {
        count++;
        lastC = c;
        if (count > 1) break;
      }
    }
    if (count === 1) {
      return placeQueenInState(s, r, lastC);
    }
  }

  // Naked single in col
  for (let c = 0; c < size; c++) {
    if (s.colDone[c]) continue;
    let count = 0;
    let lastR = -1;
    for (let r = 0; r < size; r++) {
      if (open[r * size + c]) {
        count++;
        lastR = r;
        if (count > 1) break;
      }
    }
    if (count === 1) {
      return placeQueenInState(s, lastR, c);
    }
  }

  return false;
}

/**
 * Tier 2: Intersection / pointing logic + universal neighbor blocking.
 */
function applyTier2Step(s: LogicState): boolean {
  const { size, regions, open } = s;

  // 2A. Pointing Region -> Row or Column
  for (let reg = 0; reg < size; reg++) {
    if (s.regDone[reg]) continue;
    let onlyRow = -2;
    let onlyCol = -2;
    const cands: Array<[number, number]> = [];
    for (const [r, c] of s.regionCells[reg]) {
      if (!open[r * size + c]) continue;
      cands.push([r, c]);
      if (onlyRow === -2) onlyRow = r;
      else if (onlyRow !== r) onlyRow = -1;
      if (onlyCol === -2) onlyCol = c;
      else if (onlyCol !== c) onlyCol = -1;
    }
    if (cands.length === 0) continue;

    let eliminated = false;
    if (onlyRow >= 0) {
      for (let c = 0; c < size; c++) {
        if (regions[onlyRow][c] !== reg && open[onlyRow * size + c]) {
          open[onlyRow * size + c] = 0;
          eliminated = true;
        }
      }
    }
    if (onlyCol >= 0) {
      for (let r = 0; r < size; r++) {
        if (regions[r][onlyCol] !== reg && open[r * size + onlyCol]) {
          open[r * size + onlyCol] = 0;
          eliminated = true;
        }
      }
    }
    if (eliminated) return true;

    // 2B. Universal Adjacency Blocking from Region:
    // Any cell outside this region that touches ALL candidates of this region cannot hold a Queen.
    if (cands.length <= 4) {
      const [r0, c0] = cands[0];
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const nr = r0 + dr;
          const nc = c0 + dc;
          if (nr < 0 || nr >= size || nc < 0 || nc >= size) continue;
          if (!open[nr * size + nc] || regions[nr][nc] === reg) continue;
          let touchesAll = true;
          for (let i = 1; i < cands.length; i++) {
            if (Math.abs(nr - cands[i][0]) > 1 || Math.abs(nc - cands[i][1]) > 1) {
              touchesAll = false;
              break;
            }
          }
          if (touchesAll) {
            open[nr * size + nc] = 0;
            eliminated = true;
          }
        }
      }
      if (eliminated) return true;
    }
  }

  // 2C. Row -> Region pointing + Row universal neighbor blocking
  for (let r = 0; r < size; r++) {
    if (s.rowDone[r]) continue;
    let onlyReg = -2;
    const cols: number[] = [];
    for (let c = 0; c < size; c++) {
      if (!open[r * size + c]) continue;
      cols.push(c);
      const reg = regions[r][c];
      if (onlyReg === -2) onlyReg = reg;
      else if (onlyReg !== reg) onlyReg = -1;
    }
    if (cols.length === 0) continue;

    let eliminated = false;
    if (onlyReg >= 0) {
      for (const [rr, cc] of s.regionCells[onlyReg]) {
        if (rr !== r && open[rr * size + cc]) {
          open[rr * size + cc] = 0;
          eliminated = true;
        }
      }
      if (eliminated) return true;
    }

    // Row adjacent blocking on r-1 and r+1
    if (cols.length <= 3) {
      const minC = cols[0];
      const maxC = cols[cols.length - 1];
      if (maxC - minC <= 2) {
        for (const nr of [r - 1, r + 1]) {
          if (nr < 0 || nr >= size) continue;
          for (let nc = Math.max(0, maxC - 1); nc <= Math.min(size - 1, minC + 1); nc++) {
            if (open[nr * size + nc]) {
              open[nr * size + nc] = 0;
              eliminated = true;
            }
          }
        }
        if (eliminated) return true;
      }
    }
  }

  // 2D. Col -> Region pointing + Col universal neighbor blocking
  for (let c = 0; c < size; c++) {
    if (s.colDone[c]) continue;
    let onlyReg = -2;
    const rows: number[] = [];
    for (let r = 0; r < size; r++) {
      if (!open[r * size + c]) continue;
      rows.push(r);
      const reg = regions[r][c];
      if (onlyReg === -2) onlyReg = reg;
      else if (onlyReg !== reg) onlyReg = -1;
    }
    if (rows.length === 0) continue;

    let eliminated = false;
    if (onlyReg >= 0) {
      for (const [rr, cc] of s.regionCells[onlyReg]) {
        if (cc !== c && open[rr * size + cc]) {
          open[rr * size + cc] = 0;
          eliminated = true;
        }
      }
      if (eliminated) return true;
    }

    if (rows.length <= 3) {
      const minR = rows[0];
      const maxR = rows[rows.length - 1];
      if (maxR - minR <= 2) {
        for (const nc of [c - 1, c + 1]) {
          if (nc < 0 || nc >= size) continue;
          for (let nr = Math.max(0, maxR - 1); nr <= Math.min(size - 1, minR + 1); nr++) {
            if (open[nr * size + nc]) {
              open[nr * size + nc] = 0;
              eliminated = true;
            }
          }
        }
        if (eliminated) return true;
      }
    }
  }

  return false;
}

function popcount(x: number): number {
  let c = 0;
  while (x) {
    x &= x - 1;
    c++;
  }
  return c;
}

/**
 * Tier 3A: Region-Row / Region-Col subset exclusions (pairs & triples).
 * Tier 3B: 1-step forcing deduction chain (contradiction check via Tier 1+2).
 */
function applyTier3Step(s: LogicState): boolean {
  const { size, regions, open } = s;

  // Build masks: for each unplaced region, bitmask of rows and cols it occupies
  const activeRegs: number[] = [];
  const regRowMask = new Int32Array(size);
  const regColMask = new Int32Array(size);

  for (let reg = 0; reg < size; reg++) {
    if (s.regDone[reg]) continue;
    activeRegs.push(reg);
    let rMask = 0;
    let cMask = 0;
    for (const [r, c] of s.regionCells[reg]) {
      if (open[r * size + c]) {
        rMask |= 1 << r;
        cMask |= 1 << c;
      }
    }
    regRowMask[reg] = rMask;
    regColMask[reg] = cMask;
  }

  // Subset pairs (k=2) of regions confined to 2 rows or 2 cols
  for (let i = 0; i < activeRegs.length; i++) {
    for (let j = i + 1; j < activeRegs.length; j++) {
      const a = activeRegs[i];
      const b = activeRegs[j];

      const uRow = regRowMask[a] | regRowMask[b];
      if (popcount(uRow) === 2) {
        let eliminated = false;
        for (let r = 0; r < size; r++) {
          if ((uRow & (1 << r)) === 0) continue;
          for (let c = 0; c < size; c++) {
            const reg = regions[r][c];
            if (reg !== a && reg !== b && open[r * size + c]) {
              open[r * size + c] = 0;
              eliminated = true;
            }
          }
        }
        if (eliminated) return true;
      }

      const uCol = regColMask[a] | regColMask[b];
      if (popcount(uCol) === 2) {
        let eliminated = false;
        for (let c = 0; c < size; c++) {
          if ((uCol & (1 << c)) === 0) continue;
          for (let r = 0; r < size; r++) {
            const reg = regions[r][c];
            if (reg !== a && reg !== b && open[r * size + c]) {
              open[r * size + c] = 0;
              eliminated = true;
            }
          }
        }
        if (eliminated) return true;
      }
    }
  }

  // Subset triples (k=3) of regions confined to 3 rows or 3 cols
  for (let i = 0; i < activeRegs.length; i++) {
    for (let j = i + 1; j < activeRegs.length; j++) {
      for (let k = j + 1; k < activeRegs.length; k++) {
        const a = activeRegs[i];
        const b = activeRegs[j];
        const d = activeRegs[k];

        const uRow = regRowMask[a] | regRowMask[b] | regRowMask[d];
        if (popcount(uRow) === 3) {
          let eliminated = false;
          for (let r = 0; r < size; r++) {
            if ((uRow & (1 << r)) === 0) continue;
            for (let c = 0; c < size; c++) {
              const reg = regions[r][c];
              if (reg !== a && reg !== b && reg !== d && open[r * size + c]) {
                open[r * size + c] = 0;
                eliminated = true;
              }
            }
          }
          if (eliminated) return true;
        }

        const uCol = regColMask[a] | regColMask[b] | regColMask[d];
        if (popcount(uCol) === 3) {
          let eliminated = false;
          for (let c = 0; c < size; c++) {
            if ((uCol & (1 << c)) === 0) continue;
            for (let r = 0; r < size; r++) {
              const reg = regions[r][c];
              if (reg !== a && reg !== b && reg !== d && open[r * size + c]) {
                open[r * size + c] = 0;
                eliminated = true;
              }
            }
          }
          if (eliminated) return true;
        }
      }
    }
  }

  // 3B. 1-step contradiction deduction chain:
  // If hypothesizing a Queen at (r, c) and propagating Tier 1 + Tier 2 reaches a contradiction,
  // then (r, c) is logically proven impossible.
  for (let r = 0; r < size; r++) {
    if (s.rowDone[r]) continue;
    for (let c = 0; c < size; c++) {
      if (!open[r * size + c]) continue;
      const probe = cloneLogicState(s);
      placeQueenInState(probe, r, c);
      let dead = hasContradiction(probe);
      while (!dead && probe.placedCount < size) {
        if (applyTier1Step(probe)) {
          dead = hasContradiction(probe);
        } else if (applyTier2Step(probe)) {
          dead = hasContradiction(probe);
        } else {
          break;
        }
      }
      if (dead) {
        open[r * size + c] = 0;
        return true;
      }
    }
  }

  return false;
}

/**
 * Runs the human-style logical deduction solver from lowest tier upward.
 * Never guesses — only accepts puzzles that can be completely solved through
 * deterministic logical deduction tiers (1, 2, or 3).
 */
export function gradePuzzle(size: number, regions: number[][]): GradeResult {
  const state = createLogicState(size, regions);
  let maxTierUsed: 1 | 2 | 3 = 1;
  let steps = 0;

  while (state.placedCount < size) {
    if (applyTier1Step(state)) {
      steps++;
      continue;
    }
    if (applyTier2Step(state)) {
      if (maxTierUsed < 2) maxTierUsed = 2;
      steps++;
      continue;
    }
    if (applyTier3Step(state)) {
      maxTierUsed = 3;
      steps++;
      continue;
    }
    // Stuck without guessing
    return { solvable: false, maxTierUsed, steps, solution: null };
  }

  return {
    solvable: true,
    maxTierUsed,
    steps,
    solution: Array.from(state.placedRow),
  };
}
