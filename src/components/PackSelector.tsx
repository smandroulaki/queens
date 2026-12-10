import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { DIFFICULTY_META } from '../engine/difficulty';
import type {
  CompletionRecord,
  Difficulty,
  PlayerAccount,
  SavedBoardSession,
} from '../engine/types';
import { countSolvedInPack } from '../state/storage';
import { LeaderboardPanel } from './LeaderboardPanel';
import { PWAInstallButton } from './PWAInstallButton';

interface PackSelectorProps {
  completions: Record<string, CompletionRecord>;
  sessions: Record<string, SavedBoardSession>;
  account: PlayerAccount | null;
  supabaseReady: boolean;
  isOnline: boolean;
  onPlayDifficulty: (difficulty: Difficulty) => void;
  onOpenAuth: () => void;
}

const DIFFICULTIES: Array<{
  id: Difficulty;
  swatchVar: string;
}> = [
  { id: 'easy', swatchVar: 'var(--region-3)' },
  { id: 'medium', swatchVar: 'var(--region-2)' },
  { id: 'hard', swatchVar: 'var(--region-0)' },
];

export const PackSelector: React.FC<PackSelectorProps> = ({
  completions,
  sessions,
  account,
  supabaseReady,
  isOnline,
  onPlayDifficulty,
  onOpenAuth,
}) => {
  const solvedCounts = useMemo(
    () => ({
      easy: countSolvedInPack(completions, 'easy'),
      medium: countSolvedInPack(completions, 'medium'),
      hard: countSolvedInPack(completions, 'hard'),
    }),
    [completions]
  );

  const hasPaused = useMemo(
    () => ({
      easy: Boolean(
        sessions['active:easy'] &&
          !sessions['active:easy'].isWon &&
          sessions['active:easy'].board.some((c) => c !== 0)
      ),
      medium: Boolean(
        sessions['active:medium'] &&
          !sessions['active:medium'].isWon &&
          sessions['active:medium'].board.some((c) => c !== 0)
      ),
      hard: Boolean(
        sessions['active:hard'] &&
          !sessions['active:hard'].isWon &&
          sessions['active:hard'].board.some((c) => c !== 0)
      ),
    }),
    [sessions]
  );

  return (
    <main className="max-w-3xl mx-auto px-4 pt-6 sm:pt-10 pb-16 space-y-10">
      {/* 3 Endless Difficulty Buttons: Easy, Medium, Hard */}
      <section className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {DIFFICULTIES.map(({ id, swatchVar }) => {
            const meta = DIFFICULTY_META[id];
            const solved = solvedCounts[id];
            const paused = hasPaused[id];

            return (
              <button
                key={id}
                type="button"
                onClick={() => onPlayDifficulty(id)}
                className="group min-h-[82px] sm:min-h-[120px] p-5 rounded-2xl border-2 text-left flex sm:flex-col items-center sm:items-start justify-between gap-3 transition-transform hover:brightness-95 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  backgroundColor: swatchVar,
                  borderColor: paused ? 'var(--board-region-border)' : 'transparent',
                  color: 'var(--board-queen-ink)',
                }}
              >
                <div className="flex sm:w-full items-center justify-between gap-3">
                  <span className="text-lg font-bold tracking-tight whitespace-nowrap">
                    {meta.label}
                  </span>
                  <ChevronRight className="w-4 h-4 hidden sm:block opacity-60 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all shrink-0" />
                </div>

                <div className="flex sm:w-full items-center justify-between gap-2 text-xs">
                  <span className="font-mono-tabular font-medium opacity-80 whitespace-nowrap">
                    {solved} solved
                  </span>
                  {paused ? (
                    <span className="font-semibold whitespace-nowrap">Resume</span>
                  ) : (
                    <ChevronRight className="w-4 h-4 sm:hidden opacity-60 shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end">
          <PWAInstallButton compact />
        </div>
      </section>

      {/* Leaderboard Directly Below */}
      <LeaderboardPanel
        completions={completions}
        account={account}
        supabaseReady={supabaseReady}
        isOnline={isOnline}
        onOpenAuth={onOpenAuth}
      />
    </main>
  );
};
