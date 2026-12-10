import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, RotateCcw, Shuffle, WifiOff } from 'lucide-react';
import { AuthModal } from './components/AuthModal';
import { Board } from './components/Board';
import { ControlsBar } from './components/ControlsBar';
import { PackSelector } from './components/PackSelector';
import { SettingsModal } from './components/SettingsModal';
import { StatsModal } from './components/StatsModal';
import { TopBar } from './components/TopBar';
import { WelcomeModal } from './components/WelcomeModal';
import { WinModal } from './components/WinModal';
import { DIFFICULTY_META } from './engine/difficulty';
import { takeNextPuzzle, warmPuzzleQueues } from './engine/puzzleQueue';
import type {
  CompletionRecord,
  Difficulty,
  Puzzle,
  UserPreferences,
} from './engine/types';
import {
  clearBoardSession,
  countSolvedInPack,
  getLastActiveSessionKey,
  hasSeenWelcome,
  loadAllSessions,
  loadBoardSession,
  loadCompletions,
  loadPreferences,
  loadStreak,
  markWelcomeSeen,
  recordLocalCompletion,
  savePreferences,
  setLastActiveSessionKey,
} from './state/storage';
import { useGame } from './state/useGame';
import { useSync } from './state/useSync';

interface ActivePlayViewProps {
  puzzle: Puzzle;
  preferences: UserPreferences;
  onWin: (record: CompletionRecord) => void;
  onToggleHideTimer: () => void;
  onBack: () => void;
  onNextPuzzle: (difficulty: Difficulty) => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

const ActivePlayView: React.FC<ActivePlayViewProps> = ({
  puzzle,
  preferences,
  onWin,
  onToggleHideTimer,
  onBack,
  onNextPuzzle,
  onOpenStats,
  onOpenSettings,
}) => {
  const game = useGame({
    puzzle,
    soundEnabled: preferences.soundEnabled,
    onWin,
  });

  // Keyboard Undo shortcut (Cmd+Z / Ctrl+Z)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        game.undo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [game]);

  const diff: Difficulty =
    puzzle.difficulty === 'easy' || puzzle.difficulty === 'medium' || puzzle.difficulty === 'hard'
      ? puzzle.difficulty
      : 'medium';

  const meta = DIFFICULTY_META[diff];
  const title = puzzle.number ? `${meta.label} #${puzzle.number}` : meta.label;
  const subtitle = `${puzzle.size}×${puzzle.size} · ${meta.description}`;

  return (
    <div className="min-h-[100dvh] flex flex-col">
      <TopBar
        mode="play"
        title={title}
        subtitle={subtitle}
        elapsedMs={game.elapsedMs}
        hideTimer={preferences.hideTimer}
        onToggleHideTimer={onToggleHideTimer}
        onBack={onBack}
        onOpenStats={onOpenStats}
        onOpenSettings={onOpenSettings}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-4 sm:py-6 flex flex-col lg:grid lg:grid-cols-12 lg:gap-10 lg:items-start">
        {/* Board + Controls Column */}
        <div className="lg:col-span-7 flex flex-col items-center gap-4 w-full">
          {/* Compact status feedback strip (fixed height so board never jumps) */}
          <div className="w-full max-w-[min(92vw,460px)] lg:max-w-[500px] min-h-[24px] flex items-center justify-between gap-2 text-xs">
            <span className="font-mono-tabular" style={{ color: 'var(--text-secondary)' }}>
              Queens: {game.validation.queenCount}/{puzzle.size}
            </span>

            {game.showConflicts && game.validation.reasons.length > 0 ? (
              <span
                role="alert"
                className="flex items-center gap-1.5 font-medium truncate"
                style={{ color: 'var(--conflict-ring)' }}
              >
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{game.validation.reasons[0]}</span>
              </span>
            ) : game.hintNotice ? (
              <span className="font-medium truncate" style={{ color: 'var(--accent)' }}>
                {game.hintNotice}
              </span>
            ) : game.isWon ? (
              <button
                type="button"
                onClick={() => game.setWinModalOpen(true)}
                className="flex items-center gap-1.5 font-semibold"
                style={{ color: 'var(--success)' }}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Solved · View summary</span>
              </button>
            ) : (
              <span style={{ color: 'var(--text-muted)' }}>
                Tap: Empty → X → Queen · Drag to mark X
              </span>
            )}
          </div>

          <Board
            size={puzzle.size}
            regions={puzzle.regions}
            board={game.board}
            validation={game.validation}
            showConflicts={game.showConflicts}
            hintCellIdx={game.hintCellIdx}
            isWon={game.isWon}
            onCellPointerDown={game.handleCellPointerDown}
            onBoardPointerMove={game.handleBoardPointerMove}
            onBoardPointerUp={game.handleBoardPointerUp}
          />

          <ControlsBar
            canUndo={game.canUndo}
            canClear={game.canClear}
            isWon={game.isWon}
            hintsUsed={game.hintsUsed}
            onUndo={game.undo}
            onClear={game.clearBoard}
            onHint={game.useHint}
          />

          {/* Quick Next Puzzle button inline on mobile when already won */}
          {game.isWon && (
            <div className="w-full max-w-[min(92vw,460px)] lg:hidden flex gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onNextPuzzle(diff)}
                className="flex-1 min-h-[46px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2"
                style={{
                  backgroundColor: 'var(--accent)',
                  color: 'var(--accent-contrast)',
                }}
              >
                <span>Next {meta.label} Puzzle</span>
              </button>
            </div>
          )}
        </div>

        {/* Desktop Side Panel */}
        <aside className="hidden lg:flex lg:col-span-5 flex-col gap-6 pt-8">
          <div
            className="rounded-2xl border p-5 space-y-4"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <div className="space-y-1">
              <h2 className="text-base font-semibold">Rules</h2>
              <ul
                className="text-sm space-y-1.5 leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                <li>1. Place exactly one Queen in every row and column.</li>
                <li>2. Place exactly one Queen in each colored region.</li>
                <li>3. Queens cannot touch horizontally, vertically, or diagonally.</li>
              </ul>
            </div>

            <div
              className="pt-4 border-t space-y-1.5 text-xs"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Click / Tap:</strong> Cycle Empty →
                X → Queen
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Drag:</strong> Paint or erase X
                marks across cells
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Cmd/Ctrl + Z:</strong> Undo last
                tap, swipe, or clear
              </div>
            </div>
          </div>

          <div
            className="rounded-2xl border p-5 space-y-3"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-hairline)',
            }}
          >
            <h2 className="text-base font-semibold">Session</h2>
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Board</span>
                <span className="font-mono-tabular font-medium">
                  {puzzle.size}×{puzzle.size}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span style={{ color: 'var(--text-secondary)' }}>Hints used</span>
                <span className="font-mono-tabular font-medium">{game.hintsUsed}</span>
              </div>
            </div>

            <div className="pt-2 flex gap-2">
              <button
                type="button"
                onClick={() => onNextPuzzle(diff)}
                className="flex-1 min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-subtle)]"
                style={{ borderColor: 'var(--border-strong)' }}
              >
                <Shuffle className="w-3.5 h-3.5" />
                <span>New {meta.label}</span>
              </button>

              <button
                type="button"
                onClick={game.restartPuzzle}
                className="min-h-[42px] px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 hover:bg-[var(--bg-subtle)]"
                style={{
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restart</span>
              </button>
            </div>
          </div>
        </aside>
      </main>

      <WinModal
        open={game.winModalOpen}
        puzzle={puzzle}
        elapsedMs={game.elapsedMs}
        hintsUsed={game.hintsUsed}
        onNextPuzzle={() => onNextPuzzle(diff)}
        onReplay={game.restartPuzzle}
        onBackHome={onBack}
        onClose={() => game.setWinModalOpen(false)}
      />
    </div>
  );
};

export default function App() {
  const [preferences, setPreferences] = useState<UserPreferences>(() => loadPreferences());
  const [completions, setCompletions] = useState<Record<string, CompletionRecord>>(() =>
    loadCompletions()
  );
  const [streak, setStreak] = useState(() => loadStreak());
  const [sessionsVersion, setSessionsVersion] = useState(0);

  // Restore exact active puzzle across iOS Safari background kills
  const [activePuzzle, setActivePuzzle] = useState<Puzzle | null>(() => {
    const lastKey = getLastActiveSessionKey();
    if (!lastKey) return null;
    const saved = loadBoardSession(lastKey);
    if (saved && !saved.isWon) {
      return saved.puzzle;
    }
    return null;
  });

  const [statsOpen, setStatsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [welcomeOpen, setWelcomeOpen] = useState<boolean>(() => !hasSeenWelcome());

  const handleDismissWelcome = useCallback(() => {
    markWelcomeSeen();
    setWelcomeOpen(false);
  }, []);

  // Warm the background Web Worker puzzle buffer on mount so Easy/Medium/Hard launch in 0ms
  useEffect(() => {
    warmPuzzleQueues();
  }, []);

  const sync = useSync(
    useCallback((merged: Record<string, CompletionRecord>) => {
      setCompletions(merged);
    }, [])
  );

  // Apply Light / Dark / System theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const mql = window.matchMedia('(prefers-color-scheme: dark)');

    const apply = () => {
      const dark =
        preferences.theme === 'dark' || (preferences.theme === 'system' && mql.matches);
      root.classList.toggle('dark', dark);
    };

    apply();
    mql.addEventListener('change', apply);
    return () => mql.removeEventListener('change', apply);
  }, [preferences.theme]);

  const updatePreferences = useCallback((patch: Partial<UserPreferences>) => {
    setPreferences((prev) => {
      const next = { ...prev, ...patch };
      savePreferences(next);
      return next;
    });
  }, []);

  const handleWin = useCallback(
    (record: CompletionRecord) => {
      const nextCompletions = recordLocalCompletion(record);
      setCompletions(nextCompletions);
      setStreak(loadStreak());
      setSessionsVersion((v) => v + 1);
      sync.queueCompletionForSync({
        puzzleId: record.puzzleId,
        mode: record.mode,
        timeMs: record.timeMs,
        hintsUsed: record.hintsUsed,
        completedAt: record.completedAt,
      });
    },
    [sync]
  );

  // Launch Easy/Medium/Hard: resumes paused puzzle for that difficulty if one exists, else pops next endless puzzle
  const handlePlayDifficulty = useCallback(
    (difficulty: Difficulty) => {
      const saved = loadBoardSession(`active:${difficulty}`);
      if (saved && !saved.isWon && saved.board.some((c) => c !== 0)) {
        setActivePuzzle(saved.puzzle);
        return;
      }
      clearBoardSession(`active:${difficulty}`);
      const nextNum = countSolvedInPack(loadCompletions(), difficulty) + 1;
      setActivePuzzle(takeNextPuzzle(difficulty, nextNum));
    },
    []
  );

  // Force a brand-new endless puzzle for the given difficulty (used by Next Puzzle / New button)
  const handleNextPuzzle = useCallback((difficulty: Difficulty) => {
    clearBoardSession(`active:${difficulty}`);
    const nextNum = countSolvedInPack(loadCompletions(), difficulty) + 1;
    setActivePuzzle(takeNextPuzzle(difficulty, nextNum));
    setSessionsVersion((v) => v + 1);
  }, []);

  const handleBackHome = useCallback(() => {
    setLastActiveSessionKey(null);
    setActivePuzzle(null);
    setSessionsVersion((v) => v + 1);
  }, []);

  const allSessions = useMemo(() => {
    void sessionsVersion;
    return loadAllSessions();
  }, [sessionsVersion]);

  return (
    <div
      className="min-h-[100dvh]"
      style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
    >
      {activePuzzle ? (
        <ActivePlayView
          key={activePuzzle.id}
          puzzle={activePuzzle}
          preferences={preferences}
          onWin={handleWin}
          onToggleHideTimer={() => updatePreferences({ hideTimer: !preferences.hideTimer })}
          onBack={handleBackHome}
          onNextPuzzle={handleNextPuzzle}
          onOpenStats={() => setStatsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />
      ) : (
        <>
          <TopBar
            mode="home"
            title="Queens"
            hideTimer={preferences.hideTimer}
            onToggleHideTimer={() => updatePreferences({ hideTimer: !preferences.hideTimer })}
            onOpenStats={() => setStatsOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />
          <PackSelector
            completions={completions}
            sessions={allSessions}
            account={sync.account}
            supabaseReady={sync.supabaseReady}
            isOnline={sync.isOnline}
            onPlayDifficulty={handlePlayDifficulty}
            onOpenAuth={() => setAuthOpen(true)}
          />
        </>
      )}

      {/* Non-intrusive offline indicator */}
      {!sync.isOnline && (
        <div
          role="status"
          className="fixed bottom-4 left-4 z-40 px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 shadow-md"
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-secondary)',
          }}
        >
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline · Saving locally</span>
        </div>
      )}

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        completions={completions}
        streak={streak}
        account={sync.account}
        supabaseReady={sync.supabaseReady}
        isOnline={sync.isOnline}
        onOpenAuth={() => setAuthOpen(true)}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        preferences={preferences}
        onUpdatePreferences={updatePreferences}
        account={sync.account}
        supabaseReady={sync.supabaseReady}
        isOnline={sync.isOnline}
        pendingSyncCount={sync.pendingCount}
        isSyncing={sync.isSyncing}
        onOpenAuth={() => setAuthOpen(true)}
        onOpenWelcome={() => setWelcomeOpen(true)}
        onUnlinkAccount={sync.unlinkAccount}
        onSyncNow={() => void sync.flushQueue()}
      />

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        supabaseReady={sync.supabaseReady}
        isOnline={sync.isOnline}
        onRegister={async (u, p) => {
          await sync.registerAccount(u, p);
        }}
        onLogin={async (u, p) => {
          await sync.loginAccount(u, p);
        }}
      />

      <WelcomeModal
        open={welcomeOpen}
        onDismiss={handleDismissWelcome}
        onOpenAuth={() => setAuthOpen(true)}
      />
    </div>
  );
}
