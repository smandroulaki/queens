import React, { useState } from 'react';
import { X } from 'lucide-react';
import { DIFFICULTY_META } from '../engine/difficulty';
import type { CompletionRecord, Difficulty, PlayerAccount } from '../engine/types';
import { computeStats, formatDuration, type StreakData } from '../state/storage';
import { LeaderboardPanel } from './LeaderboardPanel';

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  completions: Record<string, CompletionRecord>;
  streak: StreakData;
  account: PlayerAccount | null;
  supabaseReady: boolean;
  isOnline: boolean;
  onOpenAuth: () => void;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  open,
  onClose,
  completions,
  streak,
  account,
  supabaseReady,
  isOnline,
  onOpenAuth,
}) => {
  const [tab, setTab] = useState<'stats' | 'leaderboard'>('stats');
  const stats = computeStats(completions, streak);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 id="stats-modal-title" className="text-lg font-bold tracking-tight">
            Stats &amp; Leaderboard
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 pt-4 shrink-0">
          <div
            className="grid grid-cols-2 gap-1 p-1 rounded-xl"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
            role="tablist"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'stats'}
              onClick={() => setTab('stats')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                tab === 'stats' ? 'shadow-xs' : 'hover:opacity-80'
              }`}
              style={{
                backgroundColor: tab === 'stats' ? 'var(--bg-surface)' : 'transparent',
                color: tab === 'stats' ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              Personal Stats
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'leaderboard'}
              onClick={() => setTab('leaderboard')}
              className={`min-h-[40px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap ${
                tab === 'leaderboard' ? 'shadow-xs' : 'hover:opacity-80'
              }`}
              style={{
                backgroundColor: tab === 'leaderboard' ? 'var(--bg-surface)' : 'transparent',
                color: tab === 'leaderboard' ? 'var(--text-primary)' : 'var(--text-secondary)',
              }}
            >
              Leaderboard
            </button>
          </div>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          {tab === 'stats' ? (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div
                  className="rounded-xl p-3.5 border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="font-mono-tabular text-2xl font-bold">{stats.totalSolved}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Total Solved
                  </div>
                </div>
                <div
                  className="rounded-xl p-3.5 border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="font-mono-tabular text-2xl font-bold">
                    {stats.streak.current}
                  </div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Day Streak
                  </div>
                </div>
                <div
                  className="rounded-xl p-3.5 border"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                  }}
                >
                  <div className="font-mono-tabular text-2xl font-bold">{stats.streak.best}</div>
                  <div className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Best Streak
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold">By Difficulty</h3>
                <div
                  className="rounded-xl border overflow-hidden"
                  style={{ borderColor: 'var(--border-hairline)' }}
                >
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead>
                      <tr
                        className="border-b"
                        style={{
                          backgroundColor: 'var(--bg-canvas)',
                          borderColor: 'var(--border-hairline)',
                          color: 'var(--text-secondary)',
                        }}
                      >
                        <th className="py-2.5 px-3 font-medium">Difficulty</th>
                        <th className="py-2.5 px-3 font-medium text-right">Solved</th>
                        <th className="py-2.5 px-3 font-medium text-right">Best</th>
                        <th className="py-2.5 px-3 font-medium text-right">Avg</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(['easy', 'medium', 'hard'] as Difficulty[]).map((diff) => {
                        const row = stats.byMode[diff];
                        return (
                          <tr
                            key={diff}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <td className="py-2.5 px-3 font-medium">
                              {DIFFICULTY_META[diff].label}{' '}
                              <span
                                className="text-xs font-mono-tabular"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {DIFFICULTY_META[diff].gridLabel}
                              </span>
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular">
                              {row.solved}
                            </td>
                            <td className="py-2.5 px-3 text-right font-mono-tabular">
                              {row.bestMs !== null ? formatDuration(row.bestMs) : '—'}
                            </td>
                            <td
                              className="py-2.5 px-3 text-right font-mono-tabular"
                              style={{ color: 'var(--text-secondary)' }}
                            >
                              {row.avgMs !== null ? formatDuration(row.avgMs) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Unassisted solves (0 hints):{' '}
                  <span className="font-mono-tabular">{stats.unassistedSolved}</span> of{' '}
                  <span className="font-mono-tabular">{stats.totalSolved}</span>
                </p>
              </div>
            </>
          ) : (
            <LeaderboardPanel
              completions={completions}
              account={account}
              supabaseReady={supabaseReady}
              isOnline={isOnline}
              onOpenAuth={() => {
                onClose();
                onOpenAuth();
              }}
              showTitle={false}
            />
          )}
        </div>
      </div>
    </div>
  );
};
