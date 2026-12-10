import { useCallback, useEffect, useRef, useState } from 'react';
import type { CompletionRecord, PendingSyncItem, PlayerAccount } from '../engine/types';
import {
  hashPin,
  isSupabaseConfigured,
  loginPlayerRpc,
  registerPlayerRpc,
  submitCompletionRpc,
} from '../services/supabase';
import {
  enqueueSyncItem,
  loadAccount,
  loadCompletions,
  loadSyncQueue,
  mergeCloudCompletions,
  saveAccount,
  saveSyncQueue,
} from './storage';
import { useOnlineStatus } from './usePWAInstall';

export function useSync(onCompletionsUpdated?: (all: Record<string, CompletionRecord>) => void) {
  const isOnline = useOnlineStatus();
  const supabaseReady = isSupabaseConfigured();

  const [account, setAccount] = useState<PlayerAccount | null>(() => loadAccount());
  const [pendingCount, setPendingCount] = useState<number>(() => loadSyncQueue().length);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncError, setLastSyncError] = useState<string | null>(null);
  const flushingRef = useRef(false);

  const flushQueue = useCallback(
    async (explicitAccount?: PlayerAccount | null) => {
      const activeAccount = explicitAccount !== undefined ? explicitAccount : account;
      if (!supabaseReady || !isOnline || !activeAccount || flushingRef.current) return;

      const queue = loadSyncQueue();
      if (queue.length === 0) {
        setPendingCount(0);
        return;
      }

      flushingRef.current = true;
      setIsSyncing(true);
      setLastSyncError(null);

      const remaining: PendingSyncItem[] = [];
      for (const item of queue) {
        try {
          await submitCompletionRpc(activeAccount, item);
        } catch (err) {
          remaining.push(item);
          setLastSyncError(err instanceof Error ? err.message : 'Sync paused while offline');
        }
      }

      saveSyncQueue(remaining);
      setPendingCount(remaining.length);
      setIsSyncing(false);
      flushingRef.current = false;
    },
    [account, isOnline, supabaseReady]
  );

  // Auto-flush whenever online and account is linked
  useEffect(() => {
    if (isOnline && account && supabaseReady) {
      void flushQueue(account);
    }
  }, [isOnline, account, supabaseReady, flushQueue]);

  const queueCompletionForSync = useCallback(
    (item: PendingSyncItem) => {
      const next = enqueueSyncItem(item);
      setPendingCount(next.length);
      if (isOnline && account && supabaseReady) {
        void flushQueue(account);
      }
    },
    [account, flushQueue, isOnline, supabaseReady]
  );

  const registerAccount = useCallback(
    async (username: string, pin: string): Promise<PlayerAccount> => {
      const trimmed = username.trim();
      if (!/^[a-zA-Z0-9_]{2,20}$/.test(trimmed)) {
        throw new Error('Username must be 2–20 letters, numbers, or underscores.');
      }
      if (!/^\d{4}$/.test(pin.trim())) {
        throw new Error('PIN must be exactly 4 digits.');
      }
      const pinHash = await hashPin(trimmed, pin);
      const res = await registerPlayerRpc(trimmed, pinHash);
      const nextAcc: PlayerAccount = {
        id: res.id,
        username: res.username,
        pinHash,
        linkedAt: new Date().toISOString(),
      };
      saveAccount(nextAcc);
      setAccount(nextAcc);

      // Enqueue all existing local completions so guest progress syncs up cleanly
      const localCompletions = loadCompletions();
      let queue = loadSyncQueue();
      for (const rec of Object.values(localCompletions)) {
        queue = enqueueSyncItem({
          puzzleId: rec.puzzleId,
          mode: rec.mode,
          timeMs: rec.timeMs,
          hintsUsed: rec.hintsUsed,
          completedAt: rec.completedAt,
        });
      }
      setPendingCount(queue.length);
      void flushQueue(nextAcc);
      return nextAcc;
    },
    [flushQueue]
  );

  const loginAccount = useCallback(
    async (username: string, pin: string): Promise<PlayerAccount> => {
      const trimmed = username.trim();
      if (!trimmed) throw new Error('Enter your username.');
      if (!/^\d{4}$/.test(pin.trim())) {
        throw new Error('PIN must be exactly 4 digits.');
      }
      const pinHash = await hashPin(trimmed, pin);
      const res = await loginPlayerRpc(trimmed, pinHash);
      const nextAcc: PlayerAccount = {
        id: res.id,
        username: res.username,
        pinHash,
        linkedAt: new Date().toISOString(),
      };
      saveAccount(nextAcc);
      setAccount(nextAcc);

      // Merge restored cloud completions into local progress
      if (res.completions.length > 0) {
        const merged = mergeCloudCompletions(res.completions);
        onCompletionsUpdated?.(merged);
      }

      // Also push any local completions not yet in cloud
      const localCompletions = loadCompletions();
      const cloudIds = new Set(res.completions.map((c) => c.puzzleId));
      let queue = loadSyncQueue();
      for (const rec of Object.values(localCompletions)) {
        if (!cloudIds.has(rec.puzzleId)) {
          queue = enqueueSyncItem({
            puzzleId: rec.puzzleId,
            mode: rec.mode,
            timeMs: rec.timeMs,
            hintsUsed: rec.hintsUsed,
            completedAt: rec.completedAt,
          });
        }
      }
      setPendingCount(queue.length);
      void flushQueue(nextAcc);
      return nextAcc;
    },
    [flushQueue, onCompletionsUpdated]
  );

  const unlinkAccount = useCallback(() => {
    saveAccount(null);
    setAccount(null);
    setLastSyncError(null);
  }, []);

  return {
    account,
    isOnline,
    supabaseReady,
    pendingCount,
    isSyncing,
    lastSyncError,
    registerAccount,
    loginAccount,
    unlinkAccount,
    queueCompletionForSync,
    flushQueue,
  };
}
