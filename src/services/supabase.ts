import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { CompletionRecord, GameMode, PendingSyncItem, PlayerAccount } from '../engine/types';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY =
  (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

let client: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
}

function getClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }
  return client;
}

/**
 * Hashes the user's 4-digit PIN client-side via Web Crypto API (SHA-256)
 * salted with the normalized username before transmission.
 */
export async function hashPin(username: string, pin: string): Promise<string> {
  const normalized = `queens-v1:${username.trim().toLowerCase()}:${pin.trim()}`;
  const bytes = new TextEncoder().encode(normalized);
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const digest = await crypto.subtle.digest('SHA-256', bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Deterministic fallback for non-secure HTTP localhost contexts where crypto.subtle is unavailable
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

export interface AuthRpcResult {
  id: string;
  username: string;
  completions: CompletionRecord[];
}

export async function registerPlayerRpc(
  username: string,
  pinHash: string
): Promise<AuthRpcResult> {
  const sb = getClient();
  if (!sb) throw new Error('Cloud sync is not configured for this deployment.');

  const { data, error } = await sb.rpc('register_player', {
    p_username: username.trim(),
    p_pin_hash: pinHash,
  });

  if (error) {
    throw new Error(error.message || 'Could not register username.');
  }

  const row = Array.isArray(data) ? data[0] : data;
  if (!row || !row.player_id) {
    throw new Error('Unexpected response from registration.');
  }

  return {
    id: row.player_id,
    username: row.username,
    completions: [],
  };
}

export async function loginPlayerRpc(
  username: string,
  pinHash: string
): Promise<AuthRpcResult> {
  const sb = getClient();
  if (!sb) throw new Error('Cloud sync is not configured for this deployment.');

  const { data, error } = await sb.rpc('login_player', {
    p_username: username.trim(),
    p_pin_hash: pinHash,
  });

  if (error) {
    throw new Error(error.message || 'Invalid username or PIN.');
  }

  const payload = Array.isArray(data) ? data[0] : data;
  if (!payload || !payload.player_id) {
    throw new Error('Invalid username or PIN.');
  }

  const rawCompletions = Array.isArray(payload.completions) ? payload.completions : [];
  const completions: CompletionRecord[] = rawCompletions.map(
    (c: {
      puzzle_id: string;
      mode: GameMode;
      time_ms: number;
      hints_used: number;
      completed_at: string;
    }) => ({
      puzzleId: c.puzzle_id,
      mode: c.mode,
      timeMs: c.time_ms,
      hintsUsed: c.hints_used,
      completedAt: c.completed_at,
    })
  );

  return {
    id: payload.player_id,
    username: payload.username,
    completions,
  };
}

export async function submitCompletionRpc(
  account: PlayerAccount,
  item: PendingSyncItem
): Promise<void> {
  const sb = getClient();
  if (!sb) return;

  const { error } = await sb.rpc('submit_completion', {
    p_username: account.username,
    p_pin_hash: account.pinHash,
    p_mode: item.mode,
    p_puzzle_id: item.puzzleId,
    p_time_ms: Math.max(100, Math.round(item.timeMs)),
    p_hints_used: Math.max(0, Math.round(item.hintsUsed)),
  });

  if (error) {
    throw new Error(error.message || 'Failed to sync completion.');
  }
}

export interface OverallLeaderboardRow {
  username: string;
  total_solved: number;
  unassisted_solved: number;
  easy_solved: number;
  medium_solved: number;
  hard_solved: number;
  endless_solved: number;
  avg_time_ms: number | null;
  best_time_ms: number | null;
}

export interface CompletionLeaderboardRow {
  username: string;
  mode: GameMode;
  puzzle_id: string;
  time_ms: number;
  hints_used: number;
  completed_at: string;
}

export async function fetchOverallLeaderboard(limit = 50): Promise<OverallLeaderboardRow[]> {
  const sb = getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('leaderboard_overall')
    .select('*')
    .order('unassisted_solved', { ascending: false })
    .order('total_solved', { ascending: false })
    .order('avg_time_ms', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as OverallLeaderboardRow[];
}

export async function fetchModeLeaderboard(
  mode: GameMode,
  limit = 50
): Promise<CompletionLeaderboardRow[]> {
  const sb = getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('leaderboard_completions')
    .select('*')
    .eq('mode', mode)
    .order('hints_used', { ascending: true })
    .order('time_ms', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as CompletionLeaderboardRow[];
}

export async function fetchPuzzleLeaderboard(
  puzzleId: string,
  limit = 25
): Promise<CompletionLeaderboardRow[]> {
  const sb = getClient();
  if (!sb) return [];
  const { data, error } = await sb
    .from('leaderboard_completions')
    .select('*')
    .eq('puzzle_id', puzzleId)
    .order('hints_used', { ascending: true })
    .order('time_ms', { ascending: true })
    .limit(limit);

  if (error) throw new Error(error.message);
  return (data ?? []) as CompletionLeaderboardRow[];
}
