import React, { useState } from 'react';
import { X } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  supabaseReady: boolean;
  isOnline: boolean;
  onRegister: (username: string, pin: string) => Promise<void>;
  onLogin: (username: string, pin: string) => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  onClose,
  supabaseReady,
  isOnline,
  onRegister,
  onLogin,
}) => {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [pin, setPin] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!supabaseReady) {
      setError('Cloud sync requires Supabase environment variables to be configured.');
      return;
    }
    if (!isOnline) {
      setError('Connect to the internet to link or restore your username.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'register') {
        await onRegister(username, pin);
      } else {
        await onLogin(username, pin);
      }
      setUsername('');
      setPin('');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl border p-6 shadow-2xl pb-safe space-y-5"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-hairline)',
        }}
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 id="auth-modal-title" className="text-lg font-bold tracking-tight">
              Cloud Sync &amp; Leaderboard
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Optional — your PIN is hashed locally with SHA-256 before sending.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-xl hover:bg-[var(--bg-subtle)]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-xl"
          style={{ backgroundColor: 'var(--bg-subtle)' }}
        >
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError(null);
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'register' ? 'shadow-xs' : 'hover:opacity-80'
            }`}
            style={{
              backgroundColor: mode === 'register' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'register' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            Claim Username
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError(null);
            }}
            className={`min-h-[38px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              mode === 'login' ? 'shadow-xs' : 'hover:opacity-80'
            }`}
            style={{
              backgroundColor: mode === 'login' ? 'var(--bg-surface)' : 'transparent',
              color: mode === 'login' ? 'var(--text-primary)' : 'var(--text-secondary)',
            }}
          >
            Restore Account
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="queens-username" className="block text-xs font-semibold">
              Username
            </label>
            <input
              id="queens-username"
              type="text"
              autoComplete="username"
              maxLength={20}
              placeholder="e.g. alex_q"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full min-h-[44px] px-3.5 rounded-xl border text-sm focus:outline-2 focus:outline-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="queens-pin" className="block text-xs font-semibold">
              4-Digit PIN
            </label>
            <input
              id="queens-pin"
              type="password"
              inputMode="numeric"
              pattern="\d{4}"
              maxLength={4}
              placeholder="••••"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="w-full min-h-[44px] px-3.5 rounded-xl border text-sm font-mono-tabular tracking-[0.35em] focus:outline-2 focus:outline-[var(--accent)]"
              style={{
                backgroundColor: 'var(--bg-canvas)',
                borderColor: 'var(--border-strong)',
                color: 'var(--text-primary)',
              }}
              required
            />
          </div>

          {!supabaseReady && (
            <p className="text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Supabase keys are not configured in this build, so gameplay stays 100% local on this
              device.
            </p>
          )}

          {error && (
            <p className="text-xs font-medium" style={{ color: 'var(--conflict-ring)' }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || !supabaseReady}
            className="w-full min-h-[48px] rounded-xl font-semibold text-sm transition-transform active:scale-[0.98] disabled:opacity-45"
            style={{
              backgroundColor: 'var(--accent)',
              color: 'var(--accent-contrast)',
            }}
          >
            {submitting
              ? 'Connecting...'
              : mode === 'register'
                ? 'Claim Username & Sync Progress'
                : 'Restore Progress'}
          </button>
        </form>
      </div>
    </div>
  );
};
