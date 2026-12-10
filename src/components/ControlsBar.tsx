import React from 'react';
import { Lightbulb, RotateCcw, Trash2 } from 'lucide-react';

interface ControlsBarProps {
  canUndo: boolean;
  canClear: boolean;
  isWon: boolean;
  hintsUsed: number;
  onUndo: () => void;
  onClear: () => void;
  onHint: () => void;
}

export const ControlsBar: React.FC<ControlsBarProps> = ({
  canUndo,
  canClear,
  isWon,
  hintsUsed,
  onUndo,
  onClear,
  onHint,
}) => {
  return (
    <div className="w-full max-w-[min(92vw,460px)] lg:max-w-[500px] mx-auto grid grid-cols-3 gap-2.5">
      <button
        type="button"
        onClick={onUndo}
        disabled={!canUndo}
        className="min-h-[48px] px-3 py-2.5 rounded-xl border font-medium text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-transform active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <RotateCcw className="w-4 h-4 shrink-0" />
        <span>Undo</span>
      </button>

      <button
        type="button"
        onClick={onClear}
        disabled={!canClear}
        className="min-h-[48px] px-3 py-2.5 rounded-xl border font-medium text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-transform active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <Trash2 className="w-4 h-4 shrink-0" />
        <span>Clear</span>
      </button>

      <button
        type="button"
        onClick={onHint}
        disabled={isWon}
        className="min-h-[48px] px-3 py-2.5 rounded-xl border font-medium text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-transform active:scale-[0.97] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          color: 'var(--text-primary)',
        }}
      >
        <Lightbulb className="w-4 h-4 shrink-0" />
        <span>Hint{hintsUsed > 0 ? ` (${hintsUsed})` : ''}</span>
      </button>
    </div>
  );
};
