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
      className="sticky top-0 z-30 pt-safe border-b backdrop-blur-md"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-canvas) 88%, transparent)',
        borderColor: 'var(--border-hairline)',
      }}
    >
      <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Left zone */}
        <div className="flex items-center gap-2 min-w-0">
          {mode === 'play' && onBack ? (
            <button
              type="button"
              onClick={onBack}
              aria-label="Back to packs"
              className="min-h-[44px] min-w-[44px] -ml-2 flex items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-subtle)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{ color: 'var(--text-primary)' }}
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          ) : (
            <div className="flex items-center gap-2.5 shrink-0">
              <svg viewBox="0 0 32 32" className="w-6 h-6 shrink-0" aria-hidden="true">
                <rect width="32" height="32" rx="8" fill="#181C24" />
                <path
                  d="M7.5 22.5H24.5L26 12L20.5 16L16 9.5L11.5 16L6 12L7.5 22.5Z"
                  fill="#FFFFFF"
                />
                <rect x="7.5" y="24" width="17" height="2" rx="1" fill="#D8CCFA" />
              </svg>
              <span className="text-lg font-bold tracking-tight whitespace-nowrap">Queens</span>
            </div>
          )}

          {mode === 'play' && (
            <div className="min-w-0">
              <h1 className="text-base font-semibold leading-tight truncate">{title}</h1>
              {subtitle && (
                <p
                  className="text-xs leading-tight truncate"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {subtitle}
                </p>
              )}
            </div>
          )}
        </div>

        {/* Center/Right: Timer (play mode) + Stats & Settings */}
        <div className="flex items-center gap-1 shrink-0">
          {mode === 'play' && (
            <button
              type="button"
              onClick={onToggleHideTimer}
              aria-label={hideTimer ? 'Show timer' : 'Hide timer'}
              title={hideTimer ? 'Show timer' : 'Hide timer (keeps timing quietly)'}
              className="min-h-[44px] px-2.5 flex items-center gap-1.5 rounded-xl transition-colors hover:bg-[var(--bg-subtle)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              style={{ color: 'var(--text-secondary)' }}
            >
              {hideTimer ? (
                <>
                  <EyeOff className="w-4 h-4 shrink-0" />
                  <span className="text-xs font-medium whitespace-nowrap">Hidden</span>
                </>
              ) : (
                <>
                  <span
                    className="font-mono-tabular text-sm font-semibold whitespace-nowrap"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {formatDuration(elapsedMs)}
                  </span>
                  <Eye className="w-3.5 h-3.5 opacity-60 shrink-0" />
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenStats}
            aria-label="Statistics and leaderboards"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-subtle)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <BarChart3 className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="min-h-[44px] min-w-[44px] -mr-1.5 flex items-center justify-center rounded-xl transition-colors hover:bg-[var(--bg-subtle)] active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
            style={{ color: 'var(--text-primary)' }}
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </div>
    </header>
  );
};
