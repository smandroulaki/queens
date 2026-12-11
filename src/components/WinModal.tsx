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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="win-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="pf-card w-full sm:max-w-sm rounded-t-[32px] sm:rounded-[28px] p-6 pb-8 text-center space-y-5"
        style={{
          paddingBottom: 'calc(2rem + env(safe-area-inset-bottom, 0px))',
        }}
      >
        <div className="space-y-1.5">
          <div
            className="w-13 h-13 rounded-2xl mx-auto flex items-center justify-center"
            style={{
              backgroundColor: 'var(--pf-mint)',
              color: 'var(--pf-ink)',
              border: '3px solid var(--pf-ink)',
              boxShadow: '3px 3px 0 var(--pf-ink)',
            }}
          >
            <CheckCircle2 className="w-6 h-6 stroke-[2.5]" />
          </div>
          <p
            className="font-handwritten text-2xl leading-none pt-1 -rotate-2 inline-block"
            style={{ color: 'var(--pf-pink)' }}
          >
            nicely done!
          </p>
          <h2 id="win-modal-title" className="text-2xl font-extrabold tracking-tight">
            {title}
          </h2>
          <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            {puzzle.size}×{puzzle.size} board ·{' '}
            {hintsUsed === 0
              ? 'Unassisted solve'
              : `${hintsUsed} hint${hintsUsed === 1 ? '' : 's'} used`}
          </p>
        </div>

        <div
          className="rounded-2xl border-2 py-4 px-5"
          style={{
            backgroundColor: 'var(--bg-canvas)',
            borderColor: 'var(--brutal-border)',
          }}
        >
          <div className="text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Completion Time
          </div>
          <div className="font-mono-tabular text-3xl font-bold mt-1">
            {formatDuration(elapsedMs)}
          </div>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onNextPuzzle}
            className="pf-btn w-full min-h-[48px] text-sm flex items-center justify-center gap-2 cursor-pointer"
          >
            <span>Next {DIFFICULTY_META[diff].label} Puzzle</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={onReplay}
              className="pf-btn-alt min-h-[44px] text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Replay</span>
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="pf-btn-alt min-h-[44px] text-sm flex items-center justify-center cursor-pointer"
            >
              Home
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
