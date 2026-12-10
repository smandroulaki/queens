import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { RefreshCw, UserPlus } from 'lucide-react';
import type { CompletionRecord, PlayerAccount } from '../engine/types';
import { fetchOverallLeaderboard, type OverallLeaderboardRow } from '../services/supabase';

interface LeaderboardPanelProps {
  completions: Record<string, CompletionRecord>;
  account: PlayerAccount | null;
  supabaseReady: boolean;
  isOnline: boolean;
  onOpenAuth: () => void;
  showTitle?: boolean;
}

export const LeaderboardPanel: React.FC<LeaderboardPanelProps> = ({
  completions,
  account,
  supabaseReady,
  isOnline,
  onOpenAuth,
  showTitle = true,
}) => {
  const [rows, setRows] = useState<OverallLeaderboardRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const useRemote = supabaseReady && isOnline;

  const loadRemote = useCallback(async () => {
    if (!useRemote) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchOverallLeaderboard(50);
      // Order strictly by total solves descending
      data.sort((a, b) => b.total_solved - a.total_solved);
      setRows(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load leaderboard right now.');
    } finally {
      setLoading(false);
    }
  }, [useRemote]);

  useEffect(() => {
    void loadRemote();
  }, [loadRemote]);

  const localTotalSolved = useMemo(() => Object.keys(completions).length, [completions]);

  return (
    <section className="space-y-3.5">
      {showTitle && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold tracking-tight whitespace-nowrap">Leaderboard</h2>

          <div className="flex items-center gap-2 shrink-0">
            {!account && (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[36px] px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 whitespace-nowrap hover:bg-[var(--bg-subtle)] transition-colors"
                style={{ color: 'var(--accent)' }}
              >
                <UserPlus className="w-3.5 h-3.5 shrink-0" />
                <span>Log In / Sign Up</span>
              </button>
            )}
            {useRemote && (
              <button
                type="button"
                onClick={() => void loadRemote()}
                aria-label="Refresh leaderboard"
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)] transition-colors"
                style={{ color: 'var(--text-secondary)' }}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            )}
          </div>
        </div>
      )}

      {error && (
        <p className="text-xs" style={{ color: 'var(--conflict-ring)' }}>
          {error}
        </p>
      )}

      <div
        className="rounded-2xl border overflow-hidden"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        {useRemote ? (
          loading ? (
            <div className="py-10 text-center text-xs" style={{ color: 'var(--text-secondary)' }}>
              Loading leaderboard...
            </div>
          ) : rows.length === 0 ? (
            <div
              className="py-10 px-4 text-center text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              No solves recorded yet.
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr
                  className="border-b text-xs"
                  style={{
                    backgroundColor: 'var(--bg-canvas)',
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  <th className="py-2.5 px-4 font-medium">User</th>
                  <th className="py-2.5 px-4 font-medium text-right">Solves</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const isMe =
                    account && account.username.toLowerCase() === r.username.toLowerCase();
                  return (
                    <tr
                      key={r.username}
                      className="border-b last:border-b-0"
                      style={{
                        borderColor: 'var(--border-hairline)',
                        backgroundColor: isMe ? 'var(--accent-soft)' : undefined,
                      }}
                    >
                      <td className="py-3 px-4 font-medium">
                        {r.username}
                        {isMe && (
                          <span className="ml-1.5 text-xs" style={{ color: 'var(--accent)' }}>
                            (you)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                        {r.total_solved}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )
        ) : (
          <table className="w-full text-left text-sm">
            <thead>
              <tr
                className="border-b text-xs"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                  color: 'var(--text-secondary)',
                }}
              >
                <th className="py-2.5 px-4 font-medium">User</th>
                <th className="py-2.5 px-4 font-medium text-right">Solves</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-3 px-4 font-medium">{account?.username ?? 'You (Local)'}</td>
                <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                  {localTotalSolved}
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </div>

      {!supabaseReady && (
        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
          Local device mode. Connect Supabase in deployment secrets to compare solves with friends.
        </p>
      )}
    </section>
  );
};
