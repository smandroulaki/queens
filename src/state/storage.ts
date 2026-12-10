import type {
  CompletionRecord,
  Difficulty,
  GameMode,
  SavedBoardSession,
  UserPreferences,
} from '../engine/types';

const KEYS = {
  SESSIONS: 'queens_sessions_v1',
  ACTIVE_KEY: 'queens_active_key_v1',
  COMPLETIONS: 'queens_completions_v1',
  STREAK: 'queens_streak_v1',
  PREFS: 'queens_prefs_v1',
  THEME: 'queens_theme',
  WELCOMED: 'queens_welcomed_v1',
} as const;

export interface StreakData {
  current: number;
  best: number;
  lastSolvedDate: string | null;
}

const IDB_NAME = 'queens_pwa_store';
const IDB_STORE = 'kv';
let idbPromise: Promise<IDBDatabase | null> | null = null;

function openIDB(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (idbPromise) return idbPromise;
  idbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return idbPromise;
}

function mirrorToIDB(key: string, value: unknown): void {
  void openIDB().then((db) => {
    if (!db) return;
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(value, key);
    } catch {
      // Ignore quota / private-browsing IndexedDB errors
    }
  });
}

function readLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    if (key === KEYS.SESSIONS) {
      try {
        localStorage.removeItem(KEYS.SESSIONS);
        localStorage.setItem(key, JSON.stringify(value));
      } catch {
        // ignore
      }
    }
  }
  mirrorToIDB(key, value);
}

export function sessionKeyForPuzzle(_puzzleId: string, mode: GameMode): string {
  return `active:${mode}`;
}

export function loadAllSessions(): Record<string, SavedBoardSession> {
  return readLocal<Record<string, SavedBoardSession>>(KEYS.SESSIONS, {});
}

export function loadBoardSession(key: string): SavedBoardSession | null {
  const all = loadAllSessions();
  return all[key] ?? null;
}

export function saveBoardSession(key: string, session: SavedBoardSession): void {
  const all = loadAllSessions();
  const trimmedHistory =
    session.history.length > 250 ? session.history.slice(-250) : session.history;
  all[key] = { ...session, history: trimmedHistory, updatedAt: Date.now() };
  writeLocal(KEYS.SESSIONS, all);
  writeLocal(KEYS.ACTIVE_KEY, key);
}

export function clearBoardSession(key: string): void {
  const all = loadAllSessions();
  delete all[key];
  writeLocal(KEYS.SESSIONS, all);
}

export function getLastActiveSessionKey(): string | null {
  return readLocal<string | null>(KEYS.ACTIVE_KEY, null);
}

export function setLastActiveSessionKey(key: string | null): void {
  writeLocal(KEYS.ACTIVE_KEY, key);
}

export function loadCompletions(): Record<string, CompletionRecord> {
  return readLocal<Record<string, CompletionRecord>>(KEYS.COMPLETIONS, {});
}

export function recordLocalCompletion(rec: CompletionRecord): Record<string, CompletionRecord> {
  const all = loadCompletions();
  const prev = all[rec.puzzleId];
  if (!prev) {
    all[rec.puzzleId] = rec;
  } else if (prev.hintsUsed > 0 && rec.hintsUsed === 0) {
    all[rec.puzzleId] = rec;
  } else if (prev.hintsUsed === 0 && rec.hintsUsed > 0) {
    // Keep existing unassisted record
  } else if (rec.timeMs < prev.timeMs) {
    all[rec.puzzleId] = rec;
  }
  writeLocal(KEYS.COMPLETIONS, all);
  updateStreakOnSolve();
  return all;
}

function getLocalDateKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function loadStreak(): StreakData {
  const data = readLocal<StreakData>(KEYS.STREAK, {
    current: 0,
    best: 0,
    lastSolvedDate: null,
  });
  if (!data.lastSolvedDate) return data;

  const today = getLocalDateKey();
  const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));
  if (data.lastSolvedDate !== today && data.lastSolvedDate !== yesterday) {
    return { ...data, current: 0 };
  }
  return data;
}

export function updateStreakOnSolve(): StreakData {
  const raw = readLocal<StreakData>(KEYS.STREAK, {
    current: 0,
    best: 0,
    lastSolvedDate: null,
  });
  const today = getLocalDateKey();
  const yesterday = getLocalDateKey(new Date(Date.now() - 86400000));

  let nextCurrent = raw.current;
  if (raw.lastSolvedDate === today) {
    nextCurrent = Math.max(1, raw.current);
  } else if (raw.lastSolvedDate === yesterday) {
    nextCurrent = raw.current + 1;
  } else {
    nextCurrent = 1;
  }

  const next: StreakData = {
    current: nextCurrent,
    best: Math.max(raw.best, nextCurrent),
    lastSolvedDate: today,
  };
  writeLocal(KEYS.STREAK, next);
  return next;
}

export function loadPreferences(): UserPreferences {
  return readLocal<UserPreferences>(KEYS.PREFS, {
    theme: 'system',
    hideTimer: false,
    soundEnabled: true,
  });
}

export function savePreferences(prefs: UserPreferences): void {
  writeLocal(KEYS.PREFS, prefs);
  try {
    localStorage.setItem(KEYS.THEME, prefs.theme);
  } catch {
    // ignore
  }
}

export function hasSeenWelcome(): boolean {
  return readLocal<boolean>(KEYS.WELCOMED, false);
}

export function markWelcomeSeen(): void {
  writeLocal(KEYS.WELCOMED, true);
}

export interface ModeStats {
  solved: number;
  unassisted: number;
  bestMs: number | null;
  avgMs: number | null;
}

export interface ComputedStats {
  totalSolved: number;
  unassistedSolved: number;
  byMode: Record<GameMode, ModeStats>;
  streak: StreakData;
}

export function computeStats(
  completions: Record<string, CompletionRecord>,
  streak: StreakData
): ComputedStats {
  const modes: GameMode[] = ['easy', 'medium', 'hard', 'endless'];
  const buckets: Record<GameMode, CompletionRecord[]> = {
    easy: [],
    medium: [],
    hard: [],
    endless: [],
  };

  for (const rec of Object.values(completions)) {
    if (buckets[rec.mode]) {
      buckets[rec.mode].push(rec);
    }
  }

  const byMode = {} as Record<GameMode, ModeStats>;
  let totalSolved = 0;
  let unassistedSolved = 0;

  for (const m of modes) {
    const list = buckets[m];
    totalSolved += list.length;
    const unassisted = list.filter((r) => r.hintsUsed === 0).length;
    unassistedSolved += unassisted;
    const times = list.map((r) => r.timeMs).filter((t) => t > 0);
    const bestMs = times.length > 0 ? Math.min(...times) : null;
    const avgMs =
      times.length > 0 ? Math.round(times.reduce((a, b) => a + b, 0) / times.length) : null;
    byMode[m] = {
      solved: list.length,
      unassisted,
      bestMs,
      avgMs,
    };
  }

  return {
    totalSolved,
    unassistedSolved,
    byMode,
    streak,
  };
}

export function countSolvedByDifficulty(
  completions: Record<string, CompletionRecord>,
  difficulty: Difficulty
): number {
  let count = 0;
  for (const rec of Object.values(completions)) {
    if (rec.mode === difficulty) count++;
  }
  return count;
}

export function formatDuration(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  if (mins >= 60) {
    const hrs = Math.floor(mins / 60);
    const remMins = mins % 60;
    return `${hrs}:${String(remMins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
