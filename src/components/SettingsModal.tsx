import React from 'react';
import { HelpCircle, Monitor, Moon, Sun, Volume2, VolumeX, X } from 'lucide-react';
import type { ThemePreference, UserPreferences } from '../engine/types';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  preferences: UserPreferences;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onOpenWelcome: () => void;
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
  onOpenWelcome,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="settings-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="pf-card w-full sm:max-w-md rounded-t-[32px] sm:rounded-[28px] overflow-hidden"
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
        }}
      >
        <div
          className="px-5 py-4 border-b-2 flex items-center justify-between"
          style={{ borderColor: 'var(--border-hairline)' }}
        >
          <h2 id="settings-modal-title" className="text-xl font-extrabold tracking-tight">
            Settings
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

        <div className="p-5 space-y-5">
          {/* Appearance */}
          <div className="space-y-2.5">
            <span className="block text-xs font-bold" style={{ color: 'var(--text-secondary)' }}>
              Appearance
            </span>
            <div
              className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl border-2"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--brutal-border)',
              }}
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
                    className="min-h-[40px] px-2 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--pf-yellow)' : 'transparent',
                      color: active ? 'var(--pf-ink)' : 'var(--text-secondary)',
                      border: active ? '2px solid var(--pf-ink)' : '2px solid transparent',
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
            className="divide-y-2 rounded-2xl border-2 overflow-hidden"
            style={{
              borderColor: 'var(--brutal-border)',
              backgroundColor: 'var(--bg-canvas)',
            }}
          >
            <div className="px-4 py-3.5 flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-bold">Hide Timer</div>
                <div className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Keeps timing quietly in the background for stats
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={preferences.hideTimer}
                onClick={() => onUpdatePreferences({ hideTimer: !preferences.hideTimer })}
                className="relative w-12 h-7 rounded-full border-2 transition-colors shrink-0 cursor-pointer"
                style={{
                  backgroundColor: preferences.hideTimer ? 'var(--pf-mint)' : 'var(--bg-subtle)',
                  borderColor: 'var(--pf-ink)',
                }}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full border-2 transition-transform ${
                    preferences.hideTimer ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                  style={{
                    backgroundColor: '#FFFDF7',
                    borderColor: 'var(--pf-ink)',
                  }}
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
                  <div className="text-sm font-bold">Sound Effects</div>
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
                className="relative w-12 h-7 rounded-full border-2 transition-colors shrink-0 cursor-pointer"
                style={{
                  backgroundColor: preferences.soundEnabled ? 'var(--pf-mint)' : 'var(--bg-subtle)',
                  borderColor: 'var(--pf-ink)',
                }}
              >
                <span
                  className={`block w-4.5 h-4.5 rounded-full border-2 transition-transform ${
                    preferences.soundEnabled ? 'translate-x-5.5' : 'translate-x-0.5'
                  }`}
                  style={{
                    backgroundColor: '#FFFDF7',
                    borderColor: 'var(--pf-ink)',
                  }}
                />
              </button>
            </div>
          </div>

          {/* Reopen How to Play */}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenWelcome();
            }}
            className="pf-btn-alt w-full min-h-[44px] text-xs flex items-center justify-center gap-2 cursor-pointer"
          >
            <HelpCircle className="w-4 h-4 shrink-0" />
            <span>How to Play</span>
          </button>

          {/* PWA Install Button (hidden automatically if already standalone) */}
          <PWAInstallButton />
        </div>
      </div>
    </div>
  );
};
