import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '../state/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`flex items-center justify-center gap-2 rounded-xl font-medium whitespace-nowrap transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
          compact ? 'min-h-[40px] px-3.5 text-xs' : 'w-full min-h-[44px] px-4 text-sm'
        }`}
        style={{
          backgroundColor: 'var(--accent)',
          color: 'var(--accent-contrast)',
        }}
      >
        <Download className="w-4 h-4 shrink-0" />
        <span>Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center justify-center gap-2 rounded-xl border font-medium whitespace-nowrap transition-colors hover:bg-[var(--bg-subtle)] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
            compact ? 'min-h-[40px] px-3.5 text-xs' : 'w-full min-h-[44px] px-4 text-sm'
          }`}
          style={{
            backgroundColor: 'var(--bg-surface)',
            borderColor: 'var(--border-strong)',
            color: 'var(--text-primary)',
          }}
        >
          <Share className="w-4 h-4 shrink-0" />
          <span>Add to Home Screen</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-4"
            onClick={() => setShowIOSGuide(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="ios-install-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border p-6 shadow-xl"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-hairline)',
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 id="ios-install-title" className="text-base font-semibold">
                  Install Queens on iPhone
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close"
                  className="min-h-[40px] min-w-[40px] -mr-2 flex items-center justify-center rounded-lg hover:bg-[var(--bg-subtle)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ol
                className="space-y-2.5 text-sm leading-relaxed list-decimal list-inside"
                style={{ color: 'var(--text-secondary)' }}
              >
                <li>
                  Tap the <strong style={{ color: 'var(--text-primary)' }}>Share</strong> button in
                  Safari&apos;s toolbar.
                </li>
                <li>
                  Scroll down and choose{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>Add to Home Screen</strong>.
                </li>
                <li>
                  Tap <strong style={{ color: 'var(--text-primary)' }}>Add</strong> — Queens runs
                  100% offline as a full-screen app.
                </li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full min-h-[44px] rounded-xl text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                Done
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};
