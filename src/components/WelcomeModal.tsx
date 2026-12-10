import React from 'react';
import { UserPlus, X } from 'lucide-react';

interface WelcomeModalProps {
  open: boolean;
  onDismiss: () => void;
  onOpenAuth: () => void;
}

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  open,
  onDismiss,
  onOpenAuth,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[90dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {/* Header */}
        <div
          className="px-6 pt-5 pb-4 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <div className="flex items-center gap-2.5">
            <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" aria-hidden="true">
              <rect width="32" height="32" rx="8" fill="#181C24" />
              <path
                d="M7.5 22.5H24.5L26 12L20.5 16L16 9.5L11.5 16L6 12L7.5 22.5Z"
                fill="#FFFFFF"
              />
              <rect x="7.5" y="24" width="17" height="2" rx="1" fill="#D8CCFA" />
            </svg>
            <h2 id="welcome-modal-title" className="text-lg font-bold tracking-tight">
              Welcome to Queens
            </h2>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Close welcome guide"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div
          className="px-6 py-5 overflow-y-auto space-y-5"
          style={{ paddingBottom: 'calc(1.75rem + env(safe-area-inset-bottom, 0px))' }}
        >
          {/* How to Play */}
          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold">How to Play</h3>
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
              className="rounded-xl border px-3.5 py-3 text-xs leading-relaxed space-y-1"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-hairline)',
                color: 'var(--text-secondary)',
              }}
            >
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Tap</strong> any square to cycle:{' '}
                <span className="font-mono-tabular">Empty → X → Queen</span>.
              </div>
              <div>
                <strong style={{ color: 'var(--text-primary)' }}>Drag</strong> across squares to
                quickly paint or erase X marks.
              </div>
            </div>
          </div>

          {/* How to Log In */}
          <div className="space-y-2">
            <h3 className="text-sm font-semibold">How to Log In &amp; Sync</h3>
            <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              You can start playing offline right away as a Guest—your progress saves automatically
              on this device. To appear on the Leaderboard or sync solves across devices, tap{' '}
              <strong style={{ color: 'var(--text-primary)' }}>Link Username</strong> on the home
              screen or in Settings to claim a username and 4-digit PIN (or restore an existing one).
            </p>
          </div>

          {/* Actions */}
          <div className="pt-1 space-y-2.5">
            <button
              type="button"
              onClick={onDismiss}
              className="w-full min-h-[48px] rounded-xl font-semibold text-sm transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--accent)',
                color: 'var(--accent-contrast)',
              }}
            >
              Start Playing
            </button>

            <button
              type="button"
              onClick={() => {
                onDismiss();
                onOpenAuth();
              }}
              className="w-full min-h-[44px] rounded-xl border text-sm font-medium flex items-center justify-center gap-2 hover:bg-[var(--bg-subtle)]"
              style={{
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
            >
              <UserPlus className="w-4 h-4 shrink-0" />
              <span>Link Username &amp; PIN</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
