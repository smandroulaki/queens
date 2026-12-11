import React from 'react';
import { X } from 'lucide-react';
import { DIFFICULTY_META } from '../engine/difficulty';
import type { CompletionRecord, Difficulty } from '../engine/types';
import { computeStats, formatDuration, type StreakData } from '../state/storage';

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  completions: Record<string, CompletionRecord>;
  streak: StreakData;
}

export const StatsModal: React.FC<StatsModalProps> = ({
  open,
  onClose,
  completions,
  streak,
}) => {
  const stats = computeStats(completions, streak);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stats-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="pf-card w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-[32px] sm:rounded-[28px] overflow-hidden"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div
          className="px-5 py-4 border-b-2 flex items-center justify-between gap-3 shrink-0"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 id="stats-modal-title" className="text-xl font-extrabold tracking-tight">
            Statistics
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-6">
          <div className="grid grid-cols-3 gap-3">
            <div
              className="rounded-2xl p-3.5"
              style={{
                backgroundColor: 'var(--pf-mint)',
                color: 'var(--pf-ink)',
                border: '2.5px solid var(--pf-ink)',
                boxShadow: '3px 3px 0 var(--pf-ink)',
              }}
            >
              <div className="font-mono-tabular text-2xl font-bold">{stats.totalSolved}</div>
              <div className="text-xs font-bold mt-0.5 opacity-85">Total Solved</div>
            </div>
            <div
              className="rounded-2xl p-3.5"
              style={{
                backgroundColor: 'var(--pf-yellow)',
                color: 'var(--pf-ink)',
                border: '2.5px solid var(--pf-ink)',
                boxShadow: '3px 3px 0 var(--pf-ink)',
              }}
            >
              <div className="font-mono-tabular text-2xl font-bold">{stats.streak.current}</div>
              <div className="text-xs font-bold mt-0.5 opacity-85">Day Streak</div>
            </div>
            <div
              className="rounded-2xl p-3.5"
              style={{
                backgroundColor: 'var(--pf-pink)',
                color: 'var(--pf-ink)',
                border: '2.5px solid var(--pf-ink)',
                boxShadow: '3px 3px 0 var(--pf-ink)',
              }}
            >
              <div className="font-mono-tabular text-2xl font-bold">{stats.streak.best}</div>
              <div className="text-xs font-bold mt-0.5 opacity-85">Best Streak</div>
            </div>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-extrabold">By Difficulty</h3>
            <div
              className="rounded-2xl border-2 overflow-hidden"
              style={{ borderColor: 'var(--brutal-border)' }}
            >
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr
                    className="border-b-2"
                    style={{
                      backgroundColor: 'var(--bg-canvas)',
                      borderColor: 'var(--brutal-border)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <th className="py-2.5 px-3 font-bold">Difficulty</th>
                    <th className="py-2.5 px-3 font-bold text-right">Solved</th>
                    <th className="py-2.5 px-3 font-bold text-right">Best</th>
                    <th className="py-2.5 px-3 font-bold text-right">Avg</th>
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
                        <td className="py-2.5 px-3 font-bold">{DIFFICULTY_META[diff].label}</td>
                        <td className="py-2.5 px-3 text-right font-mono-tabular font-semibold">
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
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Unassisted solves (0 hints):{' '}
              <span className="font-mono-tabular font-bold">{stats.unassistedSolved}</span> of{' '}
              <span className="font-mono-tabular font-bold">{stats.totalSolved}</span>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
