import React from 'react';
import { ArrowRight, CheckCircle2, RotateCcw } from 'lucide-react';
import { DIFFICULTY_META } from '../engine/difficulty';
import type { Difficulty, Puzzle } from '../engine/types';
import { formatDuration } from '../state/storage';

interface WinModalProps {
  open: boolean;
  puzzle: Puzzle;
  elapsedMs: number;
  hintsUsed: number;
  onNextPuzzle: () => void;
  onReplay: () => void;
  onBackHome: () => void;
  onClose: () => void;
}

export const WinModal: React.FC<WinModalProps> = ({
  open,
  puzzle,
  elapsedMs,
  hintsUsed,
  onNextPuzzle,
  onReplay,
  onBackHome,
  onClose,
}) => {
  if (!open) return null;

  const diff: Difficulty =
    puzzle.difficulty === 'easy' || puzzle.difficulty === 'medium' || puzzle.difficulty === 'hard'
      ? puzzle.difficulty
      : 'medium';

  const title = puzzle.number
    ? `${DIFFICULTY_META[diff].label} #${puzzle.number} Solved`
    : `${DIFFICULTY_META[diff].label} Solved`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="win-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl border p-6 pb-8 shadow-2xl text-center space-y-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div className="space-y-2">
          <div
            className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
            style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
          >
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h2 id="win-modal-title" className="text-xl font-bold tracking-tight">
            {title}
          </h2>
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            {puzzle.size}×{puzzle.size} board ·{' '}
            {hintsUsed === 0
              ? 'Unassisted solve'
              : `${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} used`}
          </p>
        </div>

        <div
          className="rounded-xl border py-4 px-5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--border-hairline)',
          }}
        >
          <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Completion Time
          </div>
          <div className="font-mono-tabular text-3xl font-bold mt-1">
            {formatDuration(elapsedMs)}
          </div>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onNextPuzzle}
            className="w-full min-h-[48px] rounded-xl font-semibold text-sm flex items-center justify-center gap-2 transition-transform active:scale-[0.98]"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            <span>Next {DIFFICULTY_META[diff].label} Puzzle</span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onReplay}
              className="min-h-[44px] rounded-xl border text-sm font-medium flex items-center justify-center gap-1.5 hover:bg-[var(--bg-subtle)]"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[44px] rounded-xl border text-sm font-medium flex items-center justify-center hover:bg-[var(--bg-subtle)]"
              style={{
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-primary)',
              }}
            >
              Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
