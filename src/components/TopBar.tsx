import React from 'react';
import { ArrowLeft, BarChart3, Eye, EyeOff, Settings } from 'lucide-react';
import { formatDuration } from '../state/storage';

interface TopBarProps {
  mode: 'home' | 'play';
  title: string;
  subtitle?: string;
  elapsedMs?: number;
  hideTimer: boolean;
  onToggleHideTimer: () => void;
  onBack?: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  mode,
  title,
  subtitle,
  elapsedMs = 0,
  hideTimer,
  onToggleHideTimer,
  onBack,
  onOpenStats,
  onOpenSettings,
}) => {
  return (
    <header
      className="sticky top-0 z-30 pt-safe"
      style={{
        backgroundColor: 'var(--topbar-bg)',
        color: 'var(--topbar-ink)',
        borderBottom: '3px solid var(--pf-ink)',
      }}
    >
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Left zone */}
        <div className="flex items-center gap-2 min-w-0">
          {mode === 'play' && onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to difficulties"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-full transition-colors hover:bg-white/15 active:scale-95"
              style={{ color: 'var(--topbar-ink)' }}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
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
              <span className="text-xl font-extrabold tracking-tight whitespace-nowrap">
                Queens
              </span>
            </div>
          )}

          {mode === 'play' && (
            <div className="min-w-0">
              <h1 className="text-base font-extrabold leading-tight tracking-tight truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs leading-tight truncate opacity-80">{subtitle}</p>
              )}
            </div>
          )}
        </div>

        {/* Right: Timer (play mode) + Stats & Settings */}
        <div className="flex items-center gap-1 shrink-0">
          {mode === 'play' && (
            <button
              type="button"
              onClick={onToggleHideTimer}
              aria-label={hideTimer ? 'Show timer' : 'Hide timer'}
              title={hideTimer ? 'Show timer' : 'Hide timer (keeps timing quietly)'}
              className="min-h-[44px] px-3 flex items-center gap-1.5 rounded-full transition-colors hover:bg-white/15 active:scale-95"
              style={{ color: 'var(--topbar-ink)' }}
            >
              {hideTimer ? (
                <>
                  <EyeOff className="w-4 h-4 shrink-0 opacity-85" />
                  <span className="text-xs font-bold whitespace-nowrap opacity-85">Hidden</span>
                </>
              ) : (
                <>
                  <span
                    className="font-mono-tabular text-sm font-bold whitespace-nowrap"
                    style={{ color: 'var(--pf-yellow)' }}
                  >
                    {formatDuration(elapsedMs)}
                  </span>
                  <Eye className="w-3.5 h-3.5 opacity-75 shrink-0" />
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Statistics"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-full transition-colors hover:bg-white/15 active:scale-95"
            style={{ color: 'var(--topbar-ink)' }}
          >
            <BarChart3 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center rounded-full transition-colors hover:bg-white/15 active:scale-95"
            style={{ color: 'var(--topbar-ink)' }}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
