import React, { useMemo } from 'react';
import { ChevronRight } from 'lucide-react';
import { DIFFICULTY_META } from '../engine/difficulty';
import type {
  CompletionRecord,
  Difficulty,
  SavedBoardSession,
} from '../engine/types';
import { countSolvedByDifficulty } from '../state/storage';
import { PWAInstallButton } from './PWAInstallButton';

interface PackSelectorProps {
  completions: Record<string, CompletionRecord>;
  sessions: Record<string, SavedBoardSession>;
  onPlayDifficulty: (difficulty: Difficulty) => void;
}

const DIFFICULTIES: Array<{
  id: Difficulty;
  bgVar: string;
  cornerClass: string;
}> = [
  { id: 'easy', bgVar: 'var(--pf-mint)', cornerClass: 'rounded-[24px] sm:rounded-tr-[56px]' },
  { id: 'medium', bgVar: 'var(--pf-yellow)', cornerClass: 'rounded-[24px] sm:rounded-tl-[56px]' },
  { id: 'hard', bgVar: 'var(--pf-pink)', cornerClass: 'rounded-[24px] sm:rounded-br-[56px]' },
];

export const PackSelector: React.FC<PackSelectorProps> = ({
  completions,
  sessions,
  onPlayDifficulty,
}) => {
  const solvedCounts = useMemo(
    () => ({
      easy: countSolvedByDifficulty(completions, 'easy'),
      medium: countSolvedByDifficulty(completions, 'medium'),
      hard: countSolvedByDifficulty(completions, 'hard'),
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
    <main className="max-w-3xl mx-auto px-4 pt-8 sm:pt-14 pb-16 space-y-7">
      <div className="space-y-1">
        <p
          className="font-handwritten text-2xl sm:text-3xl leading-none -rotate-2 inline-block"
          style={{ color: 'var(--pf-pink)' }}
        >
          ready for a puzzle?
        </p>
        <h1 className="text-3xl sm:text-5xl font-extrabold tracking-[-0.03em] leading-[1.05] [text-wrap:balance]">
          Choose a difficulty
        </h1>
        <p className="text-sm sm:text-base pt-1" style={{ color: 'var(--text-secondary)' }}>
          Endless unique boards, saved automatically offline.
        </p>
      </div>

      {/* 3 Solid Neo-Brutalist Difficulty Cards matching smandroulaki.github.io */}
      <section className="space-y-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-5">
          {DIFFICULTIES.map(({ id, bgVar, cornerClass }) => {
            const meta = DIFFICULTY_META[id];
            const solved = solvedCounts[id];
            const paused = hasPaused[id];

            return (
              <button
                key={id}
                type="button"
                onClick={() => onPlayDifficulty(id)}
                className={`pf-difficulty-card group min-h-[88px] sm:min-h-[156px] p-5 sm:p-6 text-left flex sm:flex-col items-center sm:items-start justify-between gap-3 cursor-pointer ${cornerClass}`}
                style={{
                  backgroundColor: bgVar,
                }}
              >
                <div className="flex sm:w-full items-center justify-between gap-3">
                  <span className="text-2xl font-extrabold tracking-[-0.02em] whitespace-nowrap">
                    {meta.label}
                  </span>
                  <ChevronRight className="w-5 h-5 hidden sm:block stroke-[2.5] group-hover:translate-x-0.5 transition-transform shrink-0" />
                </div>

                <div className="flex sm:w-full items-center justify-between gap-2 text-sm">
                  <span className="font-mono-tabular font-bold whitespace-nowrap opacity-85">
                    {solved} solved
                  </span>
                  {paused ? (
                    <span className="font-extrabold underline decoration-2 underline-offset-2 whitespace-nowrap">
                      Resume
                    </span>
                  ) : (
                    <ChevronRight className="w-5 h-5 sm:hidden stroke-[2.5] shrink-0" />
                  )}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex justify-end pt-1">
          <PWAInstallButton compact />
        </div>
      </section>
    </main>
  );
};
