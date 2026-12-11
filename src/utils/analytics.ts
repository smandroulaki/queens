const CONSENT_KEY = 'ga-consent';
const DEFAULT_GTM_ID = 'GTM-N74J7W2H';

export type ConsentChoice = 'yes' | 'no' | null;

declare global {
  interface Window {
    __gtmLoaded?: boolean;
    dataLayer?: Array<Record<string, unknown>>;
  }
}

export function getGtmId(): string {
  const envId = import.meta.env.VITE_GTM_ID as string | undefined;
  return envId && envId.trim() ? envId.trim() : DEFAULT_GTM_ID;
}

export function readConsent(): ConsentChoice {
  try {
    const val = localStorage.getItem(CONSENT_KEY);
    if (val === 'yes' || val === 'no') return val;
    return null;
  } catch {
    return null;
  }
}

export function writeConsent(choice: 'yes' | 'no'): void {
  try {
    localStorage.setItem(CONSENT_KEY, choice);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadGTM(): void {
  if (typeof window === 'undefined' || window.__gtmLoaded) return;
  const gtmId = getGtmId();
  if (!gtmId) return;

  window.__gtmLoaded = true;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    'gtm.start': Date.now(),
    event: 'gtm.js',
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtmId)}`;
  document.head.appendChild(script);
}

export function initAnalytics(): ConsentChoice {
  const consent = readConsent();
  if (consent === 'yes') {
    loadGTM();
  }
  return consent;
}

export function trackEvent(event: string, params?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined' || !window.__gtmLoaded) return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({
    event,
    ...(params ?? {}),
  });
}
