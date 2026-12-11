import React from 'react';
import { X } from 'lucide-react';

interface WelcomeModalProps {
  open: boolean;
  onDismiss: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({ open, onDismiss }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="pf-card w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-[32px] sm:rounded-[28px] overflow-hidden"
      >
        {/* Header */}
        <div
          className="px-6 pt-5 pb-4 border-b-2 flex items-center justify-between gap-3 shrink-0"
          style={{
            backgroundColor: 'var(--topbar-bg)',
            color: 'var(--topbar-ink)',
            borderColor: 'var(--pf-ink)',
          }}
        >
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 32" className="w-7 h-7 shrink-0" aria-hidden="true">
              <rect
                x="1.5"
                y="1.5"
                width="29"
                height="29"
                rx="8"
                fill="#05061A"
                stroke="#FFD83D"
                strokeWidth="2.5"
              />
              <path
                d="M7.5 22H24.5L26 12L20.5 16L16 9.5L11.5 16L6 12L7.5 22Z"
                fill="#FFFDF7"
              />
              <rect x="7.5" y="23.5" width="17" height="2.4" rx="1.2" fill="#FFD83D" />
            </svg>
            <h2 id="welcome-modal-title" className="text-xl font-extrabold tracking-tight">
              Welcome to Queens
            </h2>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close welcome guide"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-full hover:bg-white/15 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="px-6 py-5 overflow-y-auto space-y-5"
          style={{ paddingBottom: 'calc(1.75rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <div className="space-y-2.5">
            <h3 className="text-base font-extrabold tracking-tight">How to Play</h3>
            <ul
              className="space-y-1.5 text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>1. One per row &amp; column:</strong>{' '}
                Place exactly one Queen in every row and every column.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>2. One per color:</strong> Place
                exactly one Queen inside each colored region.
              </li>
              <li>
                <strong style={{ color: 'var(--text-primary)' }}>3. No touching:</strong> Queens
                cannot touch each other—not even diagonally.
              </li>
            </ul>

            <div
              className="rounded-2xl border-2 px-4 py-3 text-xs leading-relaxed space-y-1"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--brutal-border)',
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Tap</strong> any square to cycle:{' '}
                <span className="font-mono-tabular font-semibold">Empty → X → Queen</span>.
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Drag</strong> across squares to
                quickly paint or erase X marks.
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Hint</strong> highlights a wrong
                placement without spoiling the answer.
              </div>
            </div>
          </div>

          <p className="text-xs leading-relaxed font-medium" style={{ color: 'var(--text-muted)' }}>
            Works 100% offline—your active board and stats are saved automatically on this device.
          </p>

          <button
            type="button"
            onClick={onDismiss}
            className="pf-btn w-full min-h-[48px] text-sm cursor-pointer"
          >
            Start Playing
          </button>
        </div>
      </div>
    </div>
  );
};
