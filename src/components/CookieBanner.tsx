import React, { useEffect, useState } from 'react';
import { initAnalytics, loadGTM, writeConsent } from '../utils/analytics';

export const CookieBanner: React.FC = () => {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = initAnalytics();
    if (consent === null) {
      setVisible(true);
    }
  }, []);

  if (!visible) return null;

  const handleAccept = () => {
    writeConsent('yes');
    setVisible(false);
    loadGTM();
  };

  const handleDecline = () => {
    writeConsent('no');
    setVisible(false);
  };

  return (
    <div
      role="region"
      aria-label="Cookie consent"
      className="fixed inset-x-0 bottom-0 z-40 px-4 sm:px-6 pt-3.5"
      style={{
        backgroundColor: 'var(--topbar-bg)',
        color: 'var(--topbar-ink)',
        borderTop: '3px solid var(--pf-ink)',
        paddingBottom: 'calc(0.875rem + env(safe-area-inset-bottom, 0px))',
      }}
    >
      <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 sm:gap-5">
        <p className="text-sm sm:text-base font-bold m-0">
          This site uses cookies for analytics. Is that okay?
        </p>
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleAccept}
            className="pf-btn min-h-[40px] px-5 text-sm cursor-pointer whitespace-nowrap"
          >
            Accept
          </button>
          <button
            type="button"
            onClick={handleDecline}
            className="pf-btn-alt min-h-[40px] px-5 text-sm cursor-pointer whitespace-nowrap"
          >
            Decline
          </button>
        </div>
      </div>
    </div>
  );
};
