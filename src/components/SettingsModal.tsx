import React from 'react';
import { HelpCircle, LogOut, Monitor, Moon, RefreshCw, Sun, UserPlus, Volume2, VolumeX, X } from 'lucide-react';
import type { PlayerAccount, ThemePreference, UserPreferences } from '../engine/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  account: PlayerAccount | null;
  supabaseReady: boolean;
  isOnline: boolean;
  pendingSyncCount: number;
  isSyncing: boolean;
  onOpenAuth: () => void;
  onOpenWelcome: () => void;
  onUnlinkAccount: () => void;
  onSyncNow: () => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: React.ReactNode }> = [
  { value: 'system', label: 'System', icon: <Monitor className="w-4 h-4" /> },
  { value: 'light', label: 'Light', icon: <Sun className="w-4 h-4" /> },
  { value: 'dark', label: 'Dark', icon: <Moon className="w-4 h-4" /> },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  preferences,
  onUpdatePreferences,
  account,
  supabaseReady,
  isOnline,
  pendingSyncCount,
  isSyncing,
  onOpenAuth,
  onOpenWelcome,
  onUnlinkAccount,
  onSyncNow,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border shadow-2xl overflow-hidden pb-safe"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 id="settings-modal-title" className="text-lg font-bold tracking-tight">
            Settings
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

        <div className="p-5 space-y-6">
          {/* Appearance */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Appearance
            </span>
            <div
              className="grid grid-cols-3 gap-1 p-1 rounded-xl"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
              role="group"
              aria-label="Color theme"
            >
              {THEME_OPTIONS.map((opt) => {
                const active = preferences.theme === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onUpdatePreferences({ theme: opt.value })}
                    className={`min-h-[40px] px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                      active ? 'shadow-xs' : 'hover:opacity-80'
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--bg-surface)' : 'transparent',
                      color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                    }}
                  >
                    {opt.icon}
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gameplay Toggles */}
          <div
            className="divide-y rounded-xl border overflow-hidden"
            style={{
              borderColor: 'var(--border-hairline)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-medium">Hide Timer</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Keeps timing quietly in the background for stats
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.hideTimer}
                onClick={() => onUpdatePreferences({ hideTimer: !preferences.hideTimer })}
                className="relative w-12 h-7 rounded-full transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  backgroundColor: preferences.hideTimer ? 'var(--accent)' : 'var(--border-strong)',
                }}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    preferences.hideTimer ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>

            <div
              className="px-4 py-3.5 flex items-center justify-between gap-4"
              style={{ borderColor: 'var(--border-hairline)' }}
            >
              <div className="flex items-center gap-2.5">
                {preferences.soundEnabled ? (
                  <Volume2 className="w-4 h-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                ) : (
                  <VolumeX className="w-4 h-4 shrink-0" style={{ color: 'var(--text-secondary)' }} />
                )}
                <div>
                  <div className="text-sm font-medium">Sound Effects</div>
                  <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Subtle chimes on placements and wins
                  </div>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.soundEnabled}
                onClick={() => onUpdatePreferences({ soundEnabled: !preferences.soundEnabled })}
                className="relative w-12 h-7 rounded-full transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                style={{
                  backgroundColor: preferences.soundEnabled
                    ? 'var(--accent)'
                    : 'var(--border-strong)',
                }}
              >
                <span
                  className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                    preferences.soundEnabled ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* Cloud Account & Offline Sync */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
              Cloud Sync &amp; Profile
            </span>

            {account ? (
              <div
                className="rounded-xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold">{account.username}</div>
                    <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                      {pendingSyncCount > 0
                        ? `${pendingSyncCount} run${pendingSyncCount === 1 ? '' : 's'} queued to sync`
                        : 'All completed runs synced'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {supabaseReady && isOnline && pendingSyncCount > 0 && (
                      <button
                        type="button"
                        onClick={onSyncNow}
                        disabled={isSyncing}
                        className="min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 border"
                        style={{
                          borderColor: 'var(--border-strong)',
                          backgroundColor: 'var(--bg-surface)',
                        }}
                      >
                        <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                        <span>Sync</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={onUnlinkAccount}
                      aria-label="Sign out"
                      className="min-h-[38px] px-3 rounded-lg text-xs font-medium flex items-center gap-1.5 border hover:bg-[var(--bg-subtle)]"
                      style={{
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div
                className="rounded-xl border p-4 space-y-3"
                style={{
                  backgroundColor: 'var(--bg-canvas)',
                  borderColor: 'var(--border-hairline)',
                }}
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold">Offline Guest Mode</div>
                  <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Progress is saved locally on this device. Link a username + 4-digit PIN anytime
                    to sync and join leaderboards.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAuth();
                  }}
                  className="w-full min-h-[42px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[var(--bg-subtle)]"
                  style={{
                    borderColor: 'var(--border-strong)',
                    backgroundColor: 'var(--bg-surface)',
                  }}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Link Username &amp; PIN</span>
                </button>
              </div>
            )}
          </div>

          {/* Reopen How to Play & Login Guide */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWelcome();
            }}
            className="w-full min-h-[42px] rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 hover:bg-[var(--bg-subtle)]"
            style={{
              borderColor: 'var(--border-hairline)',
              color: 'var(--text-secondary)',
            }}
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>How to Play &amp; Login Guide</span>
          </button>

          {/* PWA Install Button (hidden automatically if already standalone) */}
          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
};
